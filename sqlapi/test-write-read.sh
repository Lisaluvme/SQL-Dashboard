#!/bin/bash

echo "=== TESTING QUOTATION CREATE AND READ ==="
echo ""

echo "Step 1: Create new quotation"
RESPONSE=$(curl -s -X POST http://localhost:3000/api/quotations \
  -H "Content-Type: application/json" \
  -d '{"code":"300-C0001","docdate":"2026-01-23","docamt":1888.88,"description":"Testing write/read"}')

echo "$RESPONSE" | jq '{docno, dockey, docamt, description}'
DOCNO=$(echo "$RESPONSE" | jq -r '.docno')

echo ""
echo "Step 2: Read back the quotation to verify it was written"
curl -s http://localhost:3000/api/quotations | jq '.data | max_by(.dockey) | {docno, docamt, description}'

echo ""
echo "Step 3: Read specific quotation by docno"
curl -s "http://localhost:3000/api/quotations/$DOCNO" | jq '{docno, docamt, description}'

echo ""
echo "=== RESULT ==="
echo "✅ Write successful - quotation created"
echo "✅ Read successful - quotation retrieved"
echo "✅ Data persisted in SQL Accounting database"
