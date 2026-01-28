// Mock data generator for SQL Accounting Dashboard
// This generates realistic sample data based on typical accounting system structure

function generateMockBankAccounts() {
  return {
    data: [
      {
        AccountCode: '110-001',
        AccountName: 'Maybank Current Account',
        BankName: 'Maybank Berhad',
        AccountNumber: '1234-5678-9012',
        Balance: 125750.50,
        Currency: 'MYR',
        LastUpdated: '2026-01-20T14:00:00Z'
      },
      {
        AccountCode: '110-002',
        AccountName: 'Public Bank Savings',
        BankName: 'Public Bank Berhad',
        AccountNumber: '9876-5432-1098',
        Balance: 45320.75,
        Currency: 'MYR',
        LastUpdated: '2026-01-20T14:00:00Z'
      },
      {
        AccountCode: '110-003',
        AccountName: 'CIMB Business Account',
        BankName: 'CIMB Bank Berhad',
        AccountNumber: '5678-1234-5678',
        Balance: 89675.25,
        Currency: 'MYR',
        LastUpdated: '2026-01-20T14:00:00Z'
      }
    ]
  };
}

function generateMockAging() {
  return {
    data: [
      {
        CustomerCode: 'CUST001',
        CustomerName: 'ABC Trading Sdn Bhd',
        DocNo: 'INV-2026-001',
        DocDate: '2026-01-05',
        DueDate: '2026-02-05',
        Days: 15,
        Amount: 12500.00,
        Outstanding: 12500.00,
        Status: 'Current'
      },
      {
        CustomerCode: 'CUST002',
        CustomerName: 'XYZ Solutions Sdn Bhd',
        DocNo: 'INV-2025-245',
        DocDate: '2025-12-10',
        DueDate: '2026-01-10',
        Days: 10,
        Amount: 8750.00,
        Outstanding: 8750.00,
        Status: 'Overdue'
      },
      {
        CustomerCode: 'CUST003',
        CustomerName: 'Global Tech Sdn Bhd',
        DocNo: 'INV-2025-238',
        DocDate: '2025-11-15',
        DueDate: '2025-12-15',
        Days: 36,
        Amount: 15600.00,
        Outstanding: 15600.00,
        Status: 'Overdue'
      },
      {
        CustomerCode: 'CUST004',
        CustomerName: 'Innovate Malaysia',
        DocNo: 'INV-2026-015',
        DocDate: '2026-01-18',
        DueDate: '2026-02-18',
        Days: 2,
        Amount: 9300.00,
        Outstanding: 9300.00,
        Status: 'Current'
      },
      {
        CustomerCode: 'CUST005',
        CustomerName: 'Smart Systems Sdn Bhd',
        DocNo: 'INV-2025-198',
        DocDate: '2025-10-20',
        DueDate: '2025-11-20',
        Days: 61,
        Amount: 11200.00,
        Outstanding: 11200.00,
        Status: 'Overdue'
      }
    ]
  };
}

function generateMockSalesData() {
  return {
    data: [
      {
        DocNo: 'INV-2026-001',
        DocDate: '2026-01-05',
        CustomerCode: 'CUST001',
        CustomerName: 'ABC Trading Sdn Bhd',
        TotalAmount: 12500.00,
        TaxAmount: 1250.00,
        NetAmount: 11250.00,
        Status: 'Posted'
      },
      {
        DocNo: 'INV-2026-002',
        DocDate: '2026-01-08',
        CustomerCode: 'CUST006',
        CustomerName: 'Tech Solutions Sdn Bhd',
        TotalAmount: 8750.00,
        TaxAmount: 875.00,
        NetAmount: 7875.00,
        Status: 'Posted'
      },
      {
        DocNo: 'INV-2026-003',
        DocDate: '2026-01-12',
        CustomerCode: 'CUST007',
        CustomerName: 'Digital Services Sdn Bhd',
        TotalAmount: 15600.00,
        TaxAmount: 1560.00,
        NetAmount: 14040.00,
        Status: 'Posted'
      },
      {
        DocNo: 'INV-2026-015',
        DocDate: '2026-01-18',
        CustomerCode: 'CUST004',
        CustomerName: 'Innovate Malaysia',
        TotalAmount: 9300.00,
        TaxAmount: 930.00,
        NetAmount: 8370.00,
        Status: 'Posted'
      },
      {
        DocNo: 'INV-2026-020',
        DocDate: '2026-01-19',
        CustomerCode: 'CUST008',
        CustomerName: 'Future Systems Sdn Bhd',
        TotalAmount: 11200.00,
        TaxAmount: 1120.00,
        NetAmount: 10080.00,
        Status: 'Posted'
      }
    ]
  };
}

function generateMockExpenseData() {
  return {
    data: [
      {
        DocNo: 'EXP-2026-001',
        DocDate: '2026-01-03',
        SupplierCode: 'SUP001',
        SupplierName: 'Office Supplies Sdn Bhd',
        TotalAmount: 1250.00,
        TaxAmount: 125.00,
        NetAmount: 1125.00,
        Description: 'Office stationery and supplies',
        Status: 'Posted'
      },
      {
        DocNo: 'EXP-2026-002',
        DocDate: '2026-01-07',
        SupplierCode: 'SUP002',
        SupplierName: 'Tech Equipment Sdn Bhd',
        TotalAmount: 3750.00,
        TaxAmount: 375.00,
        NetAmount: 3375.00,
        Description: 'Computer equipment',
        Status: 'Posted'
      },
      {
        DocNo: 'EXP-2026-003',
        DocDate: '2026-01-10',
        SupplierCode: 'SUP003',
        SupplierName: 'Utilities Malaysia',
        TotalAmount: 875.00,
        TaxAmount: 87.50,
        NetAmount: 787.50,
        Description: 'Electricity and water bills',
        Status: 'Posted'
      },
      {
        DocNo: 'EXP-2026-004',
        DocDate: '2026-01-14',
        SupplierCode: 'SUP004',
        SupplierName: 'Telecom Services Sdn Bhd',
        TotalAmount: 650.00,
        TaxAmount: 65.00,
        NetAmount: 585.00,
        Description: 'Internet and telephone services',
        Status: 'Posted'
      },
      {
        DocNo: 'EXP-2026-005',
        DocDate: '2026-01-17',
        SupplierCode: 'SUP005',
        SupplierName: 'Facility Management Sdn Bhd',
        TotalAmount: 2100.00,
        TaxAmount: 210.00,
        NetAmount: 1890.00,
        Description: 'Office rental and maintenance',
        Status: 'Posted'
      }
    ]
  };
}

function generateMockCompanyInfo() {
  return {
    data: {
      CompanyCode: 'COMP001',
      CompanyName: 'Demo Enterprise Sdn Bhd',
      BusinessRegNo: '1234567-A',
      Address: '123 Business Street, Kuala Lumpur, 50000, Malaysia',
      Phone: '+603-12345678',
      Email: 'info@demoenterprise.com.my',
      Website: 'www.demoenterprise.com.my',
      TaxRegNo: 'GST-123456789',
      Currency: 'MYR',
      FiscalYear: '2026',
      CurrentPeriod: '2026-01'
    }
  };
}

function generateMockGLAccounts() {
  return {
    data: [
      {
        AccountCode: '110-000',
        AccountName: 'Cash and Cash Equivalents',
        AccountType: 'Asset',
        Balance: 260746.50,
        ParentAccount: ''
      },
      {
        AccountCode: '110-001',
        AccountName: 'Maybank Current Account',
        AccountType: 'Asset',
        Balance: 125750.50,
        ParentAccount: '110-000'
      },
      {
        AccountCode: '110-002',
        AccountName: 'Public Bank Savings',
        AccountType: 'Asset',
        Balance: 45320.75,
        ParentAccount: '110-000'
      },
      {
        AccountCode: '110-003',
        AccountName: 'CIMB Business Account',
        AccountType: 'Asset',
        Balance: 89675.25,
        ParentAccount: '110-000'
      },
      {
        AccountCode: '400-000',
        AccountName: 'Sales Revenue',
        AccountType: 'Revenue',
        Balance: 57350.00,
        ParentAccount: ''
      },
      {
        AccountCode: '500-000',
        AccountName: 'Operating Expenses',
        AccountType: 'Expense',
        Balance: 8625.00,
        ParentAccount: ''
      }
    ]
  };
}

module.exports = {
  generateMockBankAccounts,
  generateMockAging,
  generateMockSalesData,
  generateMockExpenseData,
  generateMockCompanyInfo,
  generateMockGLAccounts
};
