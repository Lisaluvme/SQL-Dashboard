const crypto = require('crypto');

class AWSv4Auth {
  constructor(accessKey, secretKey) {
    this.accessKey = accessKey;
    this.secretKey = secretKey;
    this.algorithm = 'AWS4-HMAC-SHA256';
    this.service = 'execute-api';
    this.region = 'ap-southeast-1'; // Assuming Malaysia region
    this.host = this.accessKey.includes('/') ? this.accessKey.split('/')[1] : 'ACCOUNTAPI';
  }

  getSignatureKey(date, region, service) {
    const kDate = crypto.createHmac('sha256', 'AWS4' + this.secretKey)
      .update(date).digest();

    const kRegion = crypto.createHmac('sha256', kDate)
      .update(region).digest();

    const kService = crypto.createHmac('sha256', kRegion)
      .update(service).digest();

    const kSigning = crypto.createHmac('sha256', kService)
      .update('aws4_request').digest();

    return kSigning;
  }

  createCanonicalRequest(method, endpoint, querystring, headers, payload) {
    const canonicalPath = endpoint;
    const canonicalQuerystring = querystring;

    const canonicalHeaders = Object.keys(headers)
      .sort()
      .map(key => `${key.toLowerCase()}:${headers[key]}\n`)
      .join('');

    const signedHeaders = Object.keys(headers)
      .sort()
      .map(key => key.toLowerCase())
      .join(';');

    const payloadHash = crypto.createHash('sha256')
      .update(payload).digest('hex');

    return [
      method,
      canonicalPath,
      canonicalQuerystring,
      canonicalHeaders,
      signedHeaders,
      payloadHash
    ].join('\n');
  }

  createStringToSign(date, credentialScope, canonicalRequest) {
    const hash = crypto.createHash('sha256')
      .update(canonicalRequest).digest('hex');

    return [
      this.algorithm,
      date,
      credentialScope,
      hash
    ].join('\n');
  }

  signRequest(method, endpoint, querystring = '', headers = {}, payload = '') {
    const now = new Date();
    const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
    const dateStamp = amzDate.substr(0, 8);

    const credentialScope = `${dateStamp}/${this.region}/${this.service}/aws4_request`;

    const defaultHeaders = {
      'host': this.host,
      'x-amz-date': amzDate
    };

    const allHeaders = { ...defaultHeaders, ...headers };

    const canonicalRequest = this.createCanonicalRequest(
      method, endpoint, querystring, allHeaders, payload
    );

    const stringToSign = this.createStringToSign(
      amzDate, credentialScope, canonicalRequest
    );

    const signingKey = this.getSignatureKey(dateStamp, this.region, this.service);
    const signature = crypto.createHmac('sha256', signingKey)
      .update(stringToSign).digest('hex');

    const authorizationHeader = `${this.algorithm} Credential=${this.accessKey}/${credentialScope}, SignedHeaders=${Object.keys(allHeaders).sort().map(k => k.toLowerCase()).join(';')}, Signature=${signature}`;

    return {
      ...allHeaders,
      'Authorization': authorizationHeader
    };
  }
}

module.exports = AWSv4Auth;
