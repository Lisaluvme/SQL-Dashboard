#!/bin/bash

curl -s -X POST http://localhost:3000/api/quotations \
  -H "Content-Type: application/json" \
  -d '{"code":"300-C0001","docdate":"2026-01-23","docamt":1500.00,"description":"Test quotation from dashboard"}' | jq '.'
