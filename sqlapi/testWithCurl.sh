#!/bin/bash

ACCESS_KEY="53638dc6c7b9ca1c643df5233680c327.sql.my/ACCOUNTAPI"
SECRET_KEY="a8d10a36bcfe3d33d9d6bb2ffb0daa9ce3712e10188b845a505fb67081355ce04"
HOST="53638dc6c7b9ca1c643df5233680c327.sql.my"
ACCESS_KEY_ID="53638dc6c7b9ca1c643df5233680c327"  # Just numeric part

# Get current timestamp
AMZ_DATE=$(date -u +"%Y%m%dT%H%M%SZ")
DATE_STAMP=$(date -u +"%Y%m%d")

METHOD="GET"
PATH="/salesinvoice"
QUERY="limit=10&offset=0"
REGION="ap-southeast-5"
SERVICE="sqlaccount"

# Create payload hash
PAYLOAD_HASH=$(echo -n "" | openssl dgst -sha256 -hex | awk '{print $2}')

# Create canonical query string (sorted)
CANONICAL_QUERY_STRING="limit=10&offset=0"

# Create canonical headers
CANONICAL_HEADERS="host:${HOST}\nx-amz-date:${AMZ_DATE}\n"
SIGNED_HEADERS="host;x-amz-date"

# Create canonical request
CANONICAL_REQUEST="${METHOD}\n${PATH}\n${CANONICAL_QUERY_STRING}\n${CANONICAL_HEADERS}\n${SIGNED_HEADERS}\n${PAYLOAD_HASH}"

# Hash canonical request
CANONICAL_REQUEST_HASH=$(echo -n "${CANONICAL_REQUEST}" | openssl dgst -sha256 -hex | awk '{print $2}')

# Create string to sign
ALGORITHM="AWS4-HMAC-SHA256"
CREDENTIAL_SCOPE="${DATE_STAMP}/${REGION}/${SERVICE}/aws4_request"
STRING_TO_SIGN="${ALGORITHM}\n${AMZ_DATE}\n${CREDENTIAL_SCOPE}\n${CANONICAL_REQUEST_HASH}"

# Calculate signature
kSecret=$(echo -n "AWS4${SECRET_KEY}" | xxd -r -p | openssl dgst -sha256 -hex -mac HMAC -key "$(echo -n "${DATE_STAMP}" | xxd -r -p)" | awk '{print $2}')
kDate=$(echo -n "${DATE_STAMP}" | xxd -r -p | openssl dgst -sha256 -hex -mac HMAC -key "$(echo -n "AWS4${SECRET_KEY}" | xxd -r -p)" | awk '{print $2}')
kRegion=$(echo -n "${REGION}" | xxd -r -p | openssl dgst -sha256 -hex -mac HMAC -key "$(echo -n "${kDate}" | xxd -r -p)" | awk '{print $2}')
kService=$(echo -n "${SERVICE}" | xxd -r -p | openssl dgst -sha256 -hex -mac HMAC -key "$(echo -n "${kRegion}" | xxd -r -p)" | awk '{print $2}')
kSigning=$(echo -n "aws4_request" | xxd -r -p | openssl dgst -sha256 -hex -mac HMAC -key "$(echo -n "${kService}" | xxd -r -p)" | awk '{print $2}')
SIGNATURE=$(echo -n "${STRING_TO_SIGN}" | xxd -r -p | openssl dgst -sha256 -hex -mac HMAC -key "$(echo -n "${kSigning}" | xxd -r -p)" | awk '{print $2}')

# Create authorization header
AUTHORIZATION_HEADER="${ALGORITHM} Credential=${ACCESS_KEY_ID}/${CREDENTIAL_SCOPE}, SignedHeaders=${SIGNED_HEADERS}, Signature=${SIGNATURE}"

echo "=== AWS SigV4 Test ==="
echo "AMZ_DATE: ${AMZ_DATE}"
echo "Authorization: ${AUTHORIZATION_HEADER}"
echo ""

# Make request
curl -v "https://${HOST}${PATH}?${QUERY}" \
  -H "x-amz-date: ${AMZ_DATE}" \
  -H "Authorization: ${AUTHORIZATION_HEADER}" \
  -H "Content-Type: application/json" \
  2>&1 | grep -E "< HTTP|< content-type|{.*}" | head -20
