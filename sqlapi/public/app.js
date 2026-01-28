/**
 * SQL Accounting Dashboard
 * Frontend application for displaying financial information from SQL.com.my API
 */

class AccountingDashboard {
  constructor() {
    this.apiBaseUrl = '/api';
    this.chart = null;
    this.isLoading = false;

    this.init();
  }

  init() {
    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this.setupDashboard());
    } else {
      this.setupDashboard();
    }
  }

  setupDashboard() {
    console.log('Initializing SQL Accounting Dashboard...');

    // Load all data on startup
    this.loadAllData();

    // Load quotations
    this.loadQuotations();

    // Load invoices
    this.loadInvoices();

    // Load official receipts
    this.loadOfficialReceipts();

    // Load payment vouchers
    this.loadPaymentVouchers();

    // Load delivery orders
    this.loadDeliveryOrders();

    // Load purchase orders
    this.loadPurchaseOrders();

    // Load stock items
    this.loadStockItems();

    // Set up auto-refresh every 5 minutes
    setInterval(() => this.loadAllData(), 5 * 60 * 1000);
  }

  /**
   * Load all dashboard data
   */
  async loadAllData() {
    if (this.isLoading) {
      console.log('Already loading data, skipping...');
      return;
    }

    this.isLoading = true;
    this.showLoading(true);

    try {
      // Load all data in parallel
      const [bankBalance, receivables, summary] = await Promise.all([
        this.fetchBankBalance(),
        this.fetchAccountReceivables(),
        this.fetchFinancialSummary()
      ]);

      // Update UI
      this.updateBankBalance(bankBalance);
      this.updateReceivables(receivables);
      this.updateFinancialSummary(summary);

      // Initialize or update chart
      this.initChart(summary);

    } catch (error) {
      console.error('Error loading dashboard data:', error);
      this.showError('Failed to load dashboard data. Please try again later.');
    } finally {
      this.isLoading = false;
      this.showLoading(false);
    }
  }

  /**
   * Fetch bank balance from API
   */
  async fetchBankBalance() {
    try {
      const response = await fetch(`${this.apiBaseUrl}/bank-balance`);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Error fetching bank balance:', error);
      return {
        balance: 0,
        currency: 'MYR',
        lastUpdated: new Date(),
        error: error.message
      };
    }
  }

  /**
   * Fetch account receivables from API
   */
  async fetchAccountReceivables() {
    try {
      const response = await fetch(`${this.apiBaseUrl}/account-receivables`);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Error fetching account receivables:', error);
      return {
        total: 0,
        overdue: 0,
        current: 0,
        aging: { current: 0, days1_30: 0, days31_60: 0, days61_90: 0, days91_plus: 0 },
        count: 0,
        error: error.message
      };
    }
  }

  /**
   * Fetch financial summary from API
   */
  async fetchFinancialSummary() {
    try {
      const response = await fetch(`${this.apiBaseUrl}/financial-summary`);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Error fetching financial summary:', error);
      return {
        revenue: 0,
        expenses: 0,
        profit: 0,
        period: 'current_month',
        previousRevenue: 0,
        error: error.message
      };
    }
  }

  /**
   * Update bank balance display
   */
  updateBankBalance(data) {
    const balanceElement = document.getElementById('bank-balance');
    const lastUpdatedElement = document.getElementById('bank-balance-updated');
    const salesCountElement = document.getElementById('bank-sales-count');
    const paymentCountElement = document.getElementById('bank-payments-count');

    if (!balanceElement) return;

    // Format balance
    const balance = data.balance || 0;
    const formattedBalance = this.formatCurrency(balance, data.currency || 'MYR');

    balanceElement.textContent = formattedBalance;

    // Update color based on balance
    if (balance >= 0) {
      balanceElement.className = 'metric-value positive';
    } else {
      balanceElement.className = 'metric-value negative';
    }

    // Update last updated time
    if (lastUpdatedElement && data.lastUpdated) {
      const lastUpdated = new Date(data.lastUpdated);
      lastUpdatedElement.textContent = `Last updated: ${lastUpdated.toLocaleString()}`;
    }

    // Update counts
    if (salesCountElement) {
      salesCountElement.textContent = `${data.salesCount || 0} invoices`;
    }
    if (paymentCountElement) {
      paymentCountElement.textContent = `${data.paymentCount || 0} payments`;
    }

    // Show error indicator if present
    if (data.error) {
      this.showWarning(`Bank balance data may be incomplete: ${data.error}`);
    }
  }

  /**
   * Update account receivables display
   */
  updateReceivables(data) {
    const totalElement = document.getElementById('receivables-total');
    const overdueElement = document.getElementById('receivables-overdue');
    const currentElement = document.getElementById('receivables-current');
    const countElement = document.getElementById('receivables-count');

    if (!totalElement) return;

    // Format values
    const total = data.total || 0;
    const overdue = data.overdue || 0;
    const current = data.current || 0;

    totalElement.textContent = this.formatCurrency(total, 'MYR');
    overdueElement.textContent = this.formatCurrency(overdue, 'MYR');
    currentElement.textContent = this.formatCurrency(current, 'MYR');

    // Update count
    if (countElement) {
      countElement.textContent = `${data.count || 0} customers`;
    }

    // Show aging breakdown if available
    if (data.aging) {
      this.updateAgingDisplay(data.aging);
    }

    // Show error indicator if present
    if (data.error) {
      this.showWarning(`Receivables data may be incomplete: ${data.error}`);
    }
  }

  /**
   * Update aging display
   */
  updateAgingDisplay(aging) {
    const agingContainer = document.getElementById('aging-breakdown');
    if (!agingContainer) return;

    agingContainer.innerHTML = `
      <div class="aging-item">
        <span class="aging-label">Current (0-30 days):</span>
        <span class="aging-value">${this.formatCurrency(aging.current || 0, 'MYR')}</span>
      </div>
      <div class="aging-item">
        <span class="aging-label">31-60 Days:</span>
        <span class="aging-value">${this.formatCurrency(aging.days1_30 || 0, 'MYR')}</span>
      </div>
      <div class="aging-item">
        <span class="aging-label">61-90 Days:</span>
        <span class="aging-value">${this.formatCurrency(aging.days31_60 || 0, 'MYR')}</span>
      </div>
      <div class="aging-item">
        <span class="aging-label">91-120 Days:</span>
        <span class="aging-value">${this.formatCurrency(aging.days61_90 || 0, 'MYR')}</span>
      </div>
      <div class="aging-item">
        <span class="aging-label">120+ Days Overdue:</span>
        <span class="aging-value aging-overdue">${this.formatCurrency(aging.days91_plus || 0, 'MYR')}</span>
      </div>
    `;
  }

  /**
   * Update financial summary display
   */
  updateFinancialSummary(data) {
    const revenueElement = document.getElementById('revenue');
    const expensesElement = document.getElementById('expenses');
    const profitElement = document.getElementById('profit');
    const periodElement = document.getElementById('summary-period');
    const growthElement = document.getElementById('revenue-growth');

    if (!revenueElement) return;

    // Format values
    const revenue = data.revenue || 0;
    const expenses = data.expenses || 0;
    const profit = data.profit || 0;

    revenueElement.textContent = this.formatCurrency(revenue, 'MYR');
    expensesElement.textContent = this.formatCurrency(expenses, 'MYR');
    profitElement.textContent = this.formatCurrency(profit, 'MYR');

    // Update period
    if (periodElement) {
      const now = new Date();
      const monthName = now.toLocaleString('default', { month: 'long', year: 'numeric' });
      periodElement.textContent = monthName;
    }

    // Calculate and display growth
    if (growthElement && data.previousRevenue > 0) {
      const growth = ((revenue - data.previousRevenue) / data.previousRevenue) * 100;
      const growthText = `${growth >= 0 ? '+' : ''}${growth.toFixed(1)}%`;
      growthElement.textContent = growthText;
      growthElement.className = `growth-indicator ${growth >= 0 ? 'positive' : 'negative'}`;
    } else if (growthElement) {
      growthElement.textContent = 'N/A';
      growthElement.className = 'growth-indicator';
    }

    // Show error indicator if present
    if (data.error) {
      this.showWarning(`Financial summary may be incomplete: ${data.error}`);
    }
  }

  /**
   * Initialize or update chart
   */
  initChart(data) {
    const canvas = document.getElementById('revenue-chart');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');

    // Destroy existing chart if it exists
    if (this.chart) {
      this.chart.destroy();
    }

    // Prepare data
    const revenue = data.revenue || 0;
    const expenses = data.expenses || 0;
    const profit = data.profit || 0;

    this.chart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: ['Revenue', 'Expenses', 'Profit'],
        datasets: [{
          label: 'Financial Summary',
          data: [revenue, expenses, profit],
          backgroundColor: [
            'rgba(54, 162, 235, 0.8)',
            'rgba(255, 99, 132, 0.8)',
            profit >= 0 ? 'rgba(75, 192, 192, 0.8)' : 'rgba(255, 99, 132, 0.8)'
          ],
          borderColor: [
            'rgba(54, 162, 235, 1)',
            'rgba(255, 99, 132, 1)',
            profit >= 0 ? 'rgba(75, 192, 192, 1)' : 'rgba(255, 99, 132, 1)'
          ],
          borderWidth: 1
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            callbacks: {
              label: function(context) {
                return context.dataset.label + ': ' + new Intl.NumberFormat('en-MY', {
                  style: 'currency',
                  currency: 'MYR'
                }).format(context.raw);
              }
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              callback: function(value) {
                return new Intl.NumberFormat('en-MY', {
                  style: 'currency',
                  currency: 'MYR',
                  minimumFractionDigits: 0
                }).format(value);
              }
            }
          }
        }
      }
    });
  }

  /**
   * Format currency value
   */
  formatCurrency(value, currency = 'MYR') {
    return new Intl.NumberFormat('en-MY', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 2
    }).format(value);
  }

  /**
   * Show loading state
   */
  showLoading(show) {
    const loadingOverlay = document.getElementById('loading-overlay');
    if (loadingOverlay) {
      loadingOverlay.style.display = show ? 'flex' : 'none';
    }
  }

  /**
   * Show error message
   */
  showError(message) {
    const errorNotification = document.getElementById('error-notification');
    if (errorNotification) {
      const messageElement = errorNotification.querySelector('.notification-message');
      if (messageElement) {
        messageElement.textContent = message;
      }
      errorNotification.style.display = 'flex';

      // Auto-hide after 5 seconds
      setTimeout(() => {
        errorNotification.style.display = 'none';
      }, 5000);
    }
  }

  /**
   * Show warning message
   */
  showWarning(message) {
    const warningNotification = document.getElementById('warning-notification');
    if (warningNotification) {
      const messageElement = warningNotification.querySelector('.notification-message');
      if (messageElement) {
        messageElement.textContent = message;
      }
      warningNotification.style.display = 'flex';

      // Auto-hide after 10 seconds
      setTimeout(() => {
        warningNotification.style.display = 'none';
      }, 10000);
    }
  }

  /**
   * Load quotations and update the table
   */
  async loadQuotations() {
    try {
      const response = await fetch(`${this.apiBaseUrl}/quotations?limit=20`);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      this.updateQuotationsTable(data);
    } catch (error) {
      console.error('Error loading quotations:', error);
      this.showError('Failed to load quotations');
    }
  }

  /**
   * Update quotations table with data
   */
  updateQuotationsTable(data) {
    const tbody = document.getElementById('quotations-body');
    if (!tbody) return;

    if (!data.data || data.data.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="text-center">No quotations found</td></tr>';
      return;
    }

    tbody.innerHTML = data.data.map(qt => `
      <tr>
        <td><a href="#" onclick="viewQuotation('${qt.docno}'); return false;">${qt.docno}</a></td>
        <td>${qt.docdate}</td>
        <td>${qt.companyname || qt.code}</td>
        <td class="text-right">RM ${parseFloat(qt.docamt || 0).toFixed(2)}</td>
        <td>
          <button class="btn-sm btn-secondary" onclick="viewQuotation('${qt.docno}')">View</button>
          <button class="btn-sm btn-danger" onclick="deleteQuotation(${qt.dockey})">Delete</button>
        </td>
      </tr>
    `).join('');
  }

  /**
   * Load sales invoices and update the table
   */
  async loadInvoices() {
    try {
      const response = await fetch(`${this.apiBaseUrl}/sales-invoices?offset=0&limit=100`);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      this.updateInvoicesTable(data);
    } catch (error) {
      console.error('Error loading invoices:', error);
      this.showError('Failed to load invoices');
    }
  }

  /**
   * Update invoices table with data
   */
  updateInvoicesTable(data) {
    const tbody = document.getElementById('invoices-body');
    if (!tbody) return;

    if (!data.data || data.data.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="text-center">No invoices found</td></tr>';
      return;
    }

    tbody.innerHTML = data.data.map(inv => {
      const amount = parseFloat(inv.localdocamt || inv.docamt || 0);
      return `
      <tr>
        <td><a href="#" onclick="viewInvoice('${inv.docno}'); return false;">${inv.docno}</a></td>
        <td>${inv.docdate}</td>
        <td>${inv.debcode || '-'}</td>
        <td class="text-right">RM ${amount.toFixed(2)}</td>
        <td>
          <button class="btn-sm btn-secondary" onclick="viewInvoice('${inv.docno}')">View</button>
        </td>
      </tr>
    `;
    }).join('');
  }

  /**
   * Load official receipts and update the table
   */
  async loadOfficialReceipts() {
    try {
      const response = await fetch(`${this.apiBaseUrl}/official-receipts?limit=20`);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      this.updateOfficialReceiptsTable(data);
    } catch (error) {
      console.error('Error loading official receipts:', error);
      this.showError('Failed to load official receipts');
    }
  }

  /**
   * Update official receipts table with data
   */
  updateOfficialReceiptsTable(data) {
    const tbody = document.getElementById('receipts-body');
    if (!tbody) return;

    if (!data.data || data.data.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="text-center">No official receipts found</td></tr>';
      return;
    }

    tbody.innerHTML = data.data.map(or => `
      <tr>
        <td><a href="#" onclick="viewOfficialReceipt('${or.docno}'); return false;">${or.docno}</a></td>
        <td>${or.docdate}</td>
        <td>${or.code || '-'}</td>
        <td class="text-right">RM ${parseFloat(or.docamt || 0).toFixed(2)}</td>
        <td>
          <button class="btn-sm btn-secondary" onclick="viewOfficialReceipt('${or.docno}')">View</button>
        </td>
      </tr>
    `).join('');
  }

  /**
   * Load payment vouchers and update the table
   */
  async loadPaymentVouchers() {
    try {
      const response = await fetch(`${this.apiBaseUrl}/payment-vouchers?limit=20`);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      this.updatePaymentVouchersTable(data);
    } catch (error) {
      console.error('Error loading payment vouchers:', error);
      this.showError('Failed to load payment vouchers');
    }
  }

  /**
   * Update payment vouchers table with data
   */
  updatePaymentVouchersTable(data) {
    const tbody = document.getElementById('payment-vouchers-body');
    if (!tbody) return;

    if (!data.data || data.data.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="text-center">No payment vouchers found</td></tr>';
      return;
    }

    tbody.innerHTML = data.data.map(pv => `
      <tr>
        <td><a href="#" onclick="viewPaymentVoucher('${pv.docno}'); return false;">${pv.docno}</a></td>
        <td>${pv.docdate}</td>
        <td>${pv.description || '-'}</td>
        <td class="text-right">RM ${parseFloat(pv.docamt || 0).toFixed(2)}</td>
        <td>
          <button class="btn-sm btn-secondary" onclick="viewPaymentVoucher('${pv.docno}')">View</button>
        </td>
      </tr>
    `).join('');
  }

  /**
   * Load delivery orders and update the table
   */
  async loadDeliveryOrders() {
    try {
      const response = await fetch(`${this.apiBaseUrl}/delivery-orders?limit=20`);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      this.updateDeliveryOrdersTable(data);
    } catch (error) {
      console.error('Error loading delivery orders:', error);
      this.showError('Failed to load delivery orders');
    }
  }

  /**
   * Update delivery orders table with data
   */
  updateDeliveryOrdersTable(data) {
    const tbody = document.getElementById('delivery-orders-body');
    if (!tbody) return;

    if (!data.data || data.data.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="text-center">No delivery orders found</td></tr>';
      return;
    }

    tbody.innerHTML = data.data.map(dOrder => `
      <tr>
        <td><a href="#" onclick="viewDeliveryOrder('${dOrder.docno}'); return false;">${dOrder.docno}</a></td>
        <td>${dOrder.docdate}</td>
        <td>${dOrder.debcode || '-'}</td>
        <td class="text-right">RM ${parseFloat(dOrder.localdocamt || dOrder.docamt || 0).toFixed(2)}</td>
        <td>
          <button class="btn-sm btn-secondary" onclick="viewDeliveryOrder('${dOrder.docno}')">View</button>
        </td>
      </tr>
    `).join('');
  }

  /**
   * Load purchase orders and update the table
   */
  async loadPurchaseOrders() {
    try {
      const response = await fetch(`${this.apiBaseUrl}/purchase-orders?limit=20`);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      this.updatePurchaseOrdersTable(data);
    } catch (error) {
      console.error('Error loading purchase orders:', error);
      this.showError('Failed to load purchase orders');
    }
  }

  /**
   * Update purchase orders table with data
   */
  updatePurchaseOrdersTable(data) {
    const tbody = document.getElementById('purchase-orders-body');
    if (!tbody) return;

    if (!data.data || data.data.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="text-center">No purchase orders found</td></tr>';
      return;
    }

    tbody.innerHTML = data.data.map(po => `
      <tr>
        <td><a href="#" onclick="viewPurchaseOrder('${po.docno}'); return false;">${po.docno}</a></td>
        <td>${po.docdate}</td>
        <td>${po.suppliercode || po.code || '-'}</td>
        <td class="text-right">RM ${parseFloat(po.localdocamt || po.docamt || 0).toFixed(2)}</td>
        <td>
          <button class="btn-sm btn-secondary" onclick="viewPurchaseOrder('${po.docno}')">View</button>
        </td>
      </tr>
    `).join('');
  }

  /**
   * Load stock items and update the table
   */
  async loadStockItems() {
    try {
      const response = await fetch(`${this.apiBaseUrl}/stock-items?limit=20`);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      this.updateStockItemsTable(data);
    } catch (error) {
      console.error('Error loading stock items:', error);
      this.showError('Failed to load stock items');
    }
  }

  /**
   * Update stock items table with data
   */
  updateStockItemsTable(data) {
    const tbody = document.getElementById('stock-items-body');
    if (!tbody) return;

    if (!data.data || data.data.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="text-center">No stock items found</td></tr>';
      return;
    }

    tbody.innerHTML = data.data.map(item => `
      <tr>
        <td><a href="#" onclick="viewStockItem('${item.code}'); return false;">${item.code}</a></td>
        <td>${item.description || '-'}</td>
        <td>${item.uom || '-'}</td>
        <td class="text-right">${parseFloat(item.balsqty || item.qty || 0).toFixed(2)}</td>
        <td>
          <button class="btn-sm btn-secondary" onclick="viewStockItem('${item.code}')">View</button>
        </td>
      </tr>
    `).join('');
  }
}

// Quotation-related functions

function showCreateQuotationModal() {
  const modal = document.getElementById('quotation-modal');
  if (modal) {
    // Set default date to today
    const dateInput = document.getElementById('qt-date');
    if (dateInput) {
      dateInput.value = new Date().toISOString().split('T')[0];
    }
    modal.style.display = 'flex';
  }
}

function hideCreateQuotationModal() {
  const modal = document.getElementById('quotation-modal');
  if (modal) {
    modal.style.display = 'none';
    document.getElementById('quotation-form').reset();
  }
}

async function createQuotation(event) {
  event.preventDefault();

  const form = event.target;
  const formData = new FormData(form);
  const payload = {
    code: formData.get('code'),
    docdate: formData.get('docdate'),
    docamt: parseFloat(formData.get('docamt')) || 0,
    description: formData.get('description') || ''
  };

  try {
    const response = await fetch('/api/quotations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(JSON.stringify(errorData));
    }

    const data = await response.json();

    // Show success message
    dashboard.showWarning('Quotation created successfully!');
    hideCreateQuotationModal();

    // Reload quotations
    dashboard.loadQuotations();

  } catch (error) {
    console.error('Error creating quotation:', error);

    // Try to parse the error message for better display
    let errorMessage = 'Failed to create quotation';
    try {
      const errorData = JSON.parse(error.message);
      if (errorData.apiData && errorData.apiData.error) {
        errorMessage = errorData.apiData.error.message;
      }
      if (errorData.hint) {
        errorMessage += '\n\n' + errorData.hint;
      }
      if (errorData.suggestion) {
        errorMessage += '\n\n' + errorData.suggestion;
      }
    } catch (e) {
      errorMessage = error.message;
    }

    dashboard.showError(errorMessage);
  }
}

async function viewQuotation(docno) {
  try {
    const response = await fetch(`/api/quotations/${docno}`);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();
    console.log('Quotation details:', data);

    // Populate the modal with quotation details
    const detailsHtml = `
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">
        <div>
          <h4 style="margin-bottom: 15px; color: #1e40af;">Quotation Information</h4>
          <table style="width: 100%; border-collapse: collapse;">
            <tr style="border-bottom: 1px solid #e5e7eb;">
              <td style="padding: 8px 0; color: #6b7280; font-size: 13px;">Document No:</td>
              <td style="padding: 8px 0; font-weight: 600;">${data.docno || '-'}</td>
            </tr>
            <tr style="border-bottom: 1px solid #e5e7eb;">
              <td style="padding: 8px 0; color: #6b7280; font-size: 13px;">Document Date:</td>
              <td style="padding: 8px 0;">${data.docdate || '-'}</td>
            </tr>
            <tr style="border-bottom: 1px solid #e5e7eb;">
              <td style="padding: 8px 0; color: #6b7280; font-size: 13px;">Posting Date:</td>
              <td style="padding: 8px 0;">${data.postdate || '-'}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #6b7280; font-size: 13px;">Amount:</td>
              <td style="padding: 8px 0; font-weight: 600; color: #059669; font-size: 16px;">RM ${parseFloat(data.docamt || 0).toFixed(2)}</td>
            </tr>
          </table>
        </div>
        <div>
          <h4 style="margin-bottom: 15px; color: #1e40af;">Customer Information</h4>
          <table style="width: 100%; border-collapse: collapse;">
            <tr style="border-bottom: 1px solid #e5e7eb;">
              <td style="padding: 8px 0; color: #6b7280; font-size: 13px;">Customer Code:</td>
              <td style="padding: 8px 0; font-weight: 600;">${data.code || '-'}</td>
            </tr>
            <tr style="border-bottom: 1px solid #e5e7eb;">
              <td style="padding: 8px 0; color: #6b7280; font-size: 13px;">Company Name:</td>
              <td style="padding: 8px 0;">${data.companyname || '-'}</td>
            </tr>
            <tr style="border-bottom: 1px solid #e5e7eb;">
              <td style="padding: 8px 0; color: #6b7280; font-size: 13px;">Attention:</td>
              <td style="padding: 8px 0;">${data.attention || '-'}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #6b7280; font-size: 13px;">Phone:</td>
              <td style="padding: 8px 0;">${data.phone1 || '-'}</td>
            </tr>
          </table>
        </div>
      </div>

      ${data.address1 || data.city ? `
      <div style="margin-top: 20px; padding-top: 20px; border-top: 1px solid #e5e7eb;">
        <h4 style="margin-bottom: 10px; color: #1e40af;">Address</h4>
        <p style="color: #374151; line-height: 1.6; margin: 0;">
          ${data.address1 || ''}${data.address1 && data.city ? ', ' : ''}${data.city || ''} ${data.postcode || ''} ${data.state || ''}
        </p>
      </div>
      ` : ''}

      ${data.description ? `
      <div style="margin-top: 20px; padding-top: 20px; border-top: 1px solid #e5e7eb;">
        <h4 style="margin-bottom: 10px; color: #1e40af;">Description</h4>
        <p style="color: #374151; line-height: 1.6; margin: 0; white-space: pre-wrap;">${data.description}</p>
      </div>
      ` : ''}

      <div style="margin-top: 20px; padding-top: 15px; border-top: 1px solid #e5e7eb; display: flex; justify-content: space-between; font-size: 12px; color: #9ca3af;">
        <span>Dockey: ${data.dockey}</span>
        <span>Last Modified: ${data.lastmodified ? new Date(data.lastmodified * 1000).toLocaleString() : '-'}</span>
      </div>
    `;

    document.getElementById('quotation-details').innerHTML = detailsHtml;
    document.getElementById('view-quotation-modal').style.display = 'flex';

  } catch (error) {
    console.error('Error viewing quotation:', error);
    dashboard.showError('Failed to load quotation details');
  }
}

function hideViewQuotationModal() {
  document.getElementById('view-quotation-modal').style.display = 'none';
}

async function deleteQuotation(dockey) {
  if (!confirm('Are you sure you want to delete this quotation?')) {
    return;
  }

  try {
    const response = await fetch(`/api/quotations/${dockey}`, {
      method: 'DELETE'
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    dashboard.showWarning('Quotation deleted successfully!');
    dashboard.loadQuotations();

  } catch (error) {
    console.error('Error deleting quotation:', error);
    dashboard.showError('Failed to delete quotation');
  }
}

// Invoice-related functions

async function viewInvoice(docno) {
  try {
    const response = await fetch(`/api/sales-invoices/${encodeURIComponent(docno)}`);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();
    const data = result.data;

    if (!data) {
      throw new Error('No data returned');
    }

    const amount = parseFloat(data.localdocamt || data.docamt || 0);

    const detailsHtml = `
      <div style="padding: 10px;">
        <div style="margin-bottom: 20px;">
          <h3 style="margin: 0 0 10px 0; color: #1e40af; font-size: 24px;">${data.docno}</h3>
          <p style="margin: 0; color: #6b7280; font-size: 13px;">Sales Invoice</p>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 20px;">
          <div>
            <table style="width: 100%; border-collapse: collapse;">
              <tr style="border-bottom: 1px solid #e5e7eb;">
                <td style="padding: 8px 0; color: #6b7280; font-size: 13px;">Date:</td>
                <td style="padding: 8px 0; font-weight: 600;">${data.docdate || '-'}</td>
              </tr>
              <tr style="border-bottom: 1px solid #e5e7eb;">
                <td style="padding: 8px 0; color: #6b7280; font-size: 13px;">Customer Code:</td>
                <td style="padding: 8px 0; font-weight: 600;">${data.debcode || '-'}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #6b7280; font-size: 13px;">Customer Name:</td>
                <td style="padding: 8px 0;">${data.description || '-'}</td>
              </tr>
            </table>
          </div>
          <div>
            <table style="width: 100%; border-collapse: collapse;">
              <tr style="border-bottom: 1px solid #e5e7eb;">
                <td style="padding: 8px 0; color: #6b7280; font-size: 13px;">Document Amount:</td>
                <td style="padding: 8px 0; font-weight: 600; color: #059669; font-size: 16px;">RM ${amount.toFixed(2)}</td>
              </tr>
              <tr style="border-bottom: 1px solid #e5e7eb;">
                <td style="padding: 8px 0; color: #6b7280; font-size: 13px;">Currency:</td>
                <td style="padding: 8px 0;">${data.currencycode || 'MYR'}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #6b7280; font-size: 13px;">Local Amount:</td>
                <td style="padding: 8px 0; font-weight: 600;">RM ${amount.toFixed(2)}</td>
              </tr>
            </table>
          </div>
        </div>

        ${data.detail && data.detail.length > 0 ? `
        <div style="margin-top: 20px; padding-top: 20px; border-top: 1px solid #e5e7eb;">
          <h4 style="margin-bottom: 10px; color: #1e40af;">Invoice Details</h4>
          <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
            <thead>
              <tr style="border-bottom: 2px solid #e5e7eb; background: #f9fafb;">
                <th style="padding: 10px; text-align: left; color: #6b7280;">Item</th>
                <th style="padding: 10px; text-align: right; color: #6b7280;">Qty</th>
                <th style="padding: 10px; text-align: right; color: #6b7280;">Unit Price</th>
                <th style="padding: 10px; text-align: right; color: #6b7280;">Amount</th>
              </tr>
            </thead>
            <tbody>
              ${data.detail.map(item => `
                <tr style="border-bottom: 1px solid #e5e7eb;">
                  <td style="padding: 10px;">${item.description || item.itemcode || '-'}</td>
                  <td style="padding: 10px; text-align: right;">${item.qty || 0}</td>
                  <td style="padding: 10px; text-align: right;">RM ${parseFloat(item.unitprice || 0).toFixed(2)}</td>
                  <td style="padding: 10px; text-align: right;">RM ${parseFloat(item.amount || 0).toFixed(2)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        ` : ''}

        <div style="margin-top: 20px; padding-top: 15px; border-top: 1px solid #e5e7eb; display: flex; justify-content: space-between; font-size: 12px; color: #9ca3af;">
          <span>Document Date: ${data.docdate}</span>
          <span>Last Modified: ${data.lastmodified ? new Date(data.lastmodified * 1000).toLocaleString() : '-'}</span>
        </div>
      </div>
    `;

    document.getElementById('invoice-details').innerHTML = detailsHtml;
    document.getElementById('view-invoice-modal').style.display = 'flex';

  } catch (error) {
    console.error('Error viewing invoice:', error);
    dashboard.showError('Failed to load invoice details');
  }
}

function hideViewInvoiceModal() {
  document.getElementById('view-invoice-modal').style.display = 'none';
}

// View functions for new document types
async function viewOfficialReceipt(docno) {
  try {
    const response = await fetch(`/api/official-receipts/${encodeURIComponent(docno)}`);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();
    console.log('Official Receipt details:', data);

    const amount = parseFloat(data.docamt || 0);
    alert(`Official Receipt: ${data.docno}\nDate: ${data.docdate}\nAmount: RM ${amount.toFixed(2)}\nCustomer: ${data.code || '-'}`);
  } catch (error) {
    console.error('Error viewing official receipt:', error);
    dashboard.showError('Failed to load official receipt details');
  }
}

async function viewPaymentVoucher(docno) {
  try {
    const response = await fetch(`/api/payment-vouchers/${encodeURIComponent(docno)}`);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();
    console.log('Payment Voucher details:', data);

    const amount = parseFloat(data.docamt || 0);
    alert(`Payment Voucher: ${data.docno}\nDate: ${data.docdate}\nAmount: RM ${amount.toFixed(2)}\nDescription: ${data.description || '-'}`);
  } catch (error) {
    console.error('Error viewing payment voucher:', error);
    dashboard.showError('Failed to load payment voucher details');
  }
}

async function viewDeliveryOrder(docno) {
  try {
    const response = await fetch(`/api/delivery-orders/${encodeURIComponent(docno)}`);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();
    console.log('Delivery Order details:', data);

    const amount = parseFloat(data.localdocamt || data.docamt || 0);
    alert(`Delivery Order: ${data.docno}\nDate: ${data.docdate}\nAmount: RM ${amount.toFixed(2)}\nCustomer: ${data.debcode || '-'}`);
  } catch (error) {
    console.error('Error viewing delivery order:', error);
    dashboard.showError('Failed to load delivery order details');
  }
}

async function viewPurchaseOrder(docno) {
  try {
    const response = await fetch(`/api/purchase-orders/${encodeURIComponent(docno)}`);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();
    console.log('Purchase Order details:', data);

    const amount = parseFloat(data.localdocamt || data.docamt || 0);
    alert(`Purchase Order: ${data.docno}\nDate: ${data.docdate}\nAmount: RM ${amount.toFixed(2)}\nSupplier: ${data.suppliercode || data.code || '-'}`);
  } catch (error) {
    console.error('Error viewing purchase order:', error);
    dashboard.showError('Failed to load purchase order details');
  }
}

async function viewStockItem(code) {
  try {
    const response = await fetch(`/api/stock-items/${encodeURIComponent(code)}`);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();
    console.log('Stock Item details:', data);

    const qty = parseFloat(data.balsqty || data.qty || 0);
    alert(`Stock Item: ${data.code}\nDescription: ${data.description || '-'}\nUOM: ${data.uom || '-'}\nStock Qty: ${qty.toFixed(2)}`);
  } catch (error) {
    console.error('Error viewing stock item:', error);
    dashboard.showError('Failed to load stock item details');
  }
}

// Initialize dashboard when page loads
const dashboard = new AccountingDashboard();

// Make dashboard available globally for debugging
window.dashboard = dashboard;

// ===== CHATBOT FUNCTIONS =====

// Store conversation history
let conversationHistory = [];

// Prevent duplicate submissions
let isSendingMessage = false;

/**
 * Send chat message to AI
 */
async function sendChatMessage(event) {
  if (event) {
    event.preventDefault();
  }

  // Prevent multiple simultaneous requests
  if (isSendingMessage) {
    console.log('Already sending a message, please wait...');
    return;
  }

  const input = document.getElementById('chat-input');
  const message = input.value.trim();

  if (!message) return;

  // Add user message to chat
  addChatMessage('user', message);

  // Set sending flag
  isSendingMessage = true;

  // Clear input and disable send button
  input.value = '';
  setChatLoading(true);

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        message: message,
        conversationHistory: conversationHistory
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();

    if (data.success) {
      // Add bot response to chat
      addChatMessage('bot', data.response);

      // Add to conversation history
      conversationHistory.push(
        { role: 'user', content: message },
        { role: 'assistant', content: data.response }
      );

      // Keep only last 20 messages
      if (conversationHistory.length > 20) {
        conversationHistory = conversationHistory.slice(-20);
      }

      // Refresh activities if a tool was called
      if (data.toolResults && data.toolResults.length > 0) {
        refreshActivities();

        // Refresh dashboard data based on what tools were used
        const toolsUsed = data.toolResults.map(result => result.name).join(', ');
        console.log('Tools used:', toolsUsed);

        // Refresh all dashboard data if any document was created
        if (toolsUsed.includes('create_quotation') ||
            toolsUsed.includes('create_invoice') ||
            toolsUsed.includes('create_delivery_order') ||
            toolsUsed.includes('create_purchase_order')) {

          console.log('Document created, refreshing dashboard data...');

          // Add a system message to show data is being refreshed
          addChatMessage('system', '📊 Refreshing dashboard data...');

          // Refresh all dashboard data
          if (window.dashboard) {
            await window.dashboard.loadAllData();
            await window.dashboard.loadQuotations();
            await window.dashboard.loadInvoices();
            console.log('Dashboard data refreshed successfully!');

            // Show success message
            setTimeout(() => {
              addChatMessage('system', '✅ Dashboard data refreshed successfully!');
            }, 500);
          }
        }
      }
    } else {
      addChatMessage('bot', 'I apologize, but I encountered an error. Please try again.');
    }

  } catch (error) {
    console.error('Chat error:', error);
    addChatMessage('bot', 'Sorry, I\'m having trouble connecting. Please try again later.');
  } finally {
    isSendingMessage = false;
    setChatLoading(false);
    input.focus();
  }
}

/**
 * Add message to chat UI
 */
function addChatMessage(type, text) {
  const container = document.getElementById('chat-messages');
  const messageDiv = document.createElement('div');
  messageDiv.className = `chat-message ${type}-message`;

  const avatar = type === 'user' ? '👤' : type === 'system' ? '⚙️' : '🤖';
  const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  messageDiv.innerHTML = `
    <div class="message-avatar">${avatar}</div>
    <div class="message-content">
      <div class="message-text">${formatMessage(text)}</div>
      <div class="message-time">${time}</div>
    </div>
  `;

  container.appendChild(messageDiv);
  container.scrollTop = container.scrollHeight;
}

/**
 * Format message with basic markdown-like formatting
 */
function formatMessage(text) {
  // Convert line breaks to <br>
  text = text.replace(/\n/g, '<br>');

  // Bold **text**
  text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

  // Italic *text*
  text = text.replace(/\*([^*]+)\*/g, '<em>$1</em>');

  // Code `text`
  text = text.replace(/`([^`]+)`/g, '<code style="background: rgba(0,0,0,0.1); padding: 2px 6px; border-radius: 4px;">$1</code>');

  return text;
}

/**
 * Set chat loading state
 */
function setChatLoading(isLoading) {
  const sendBtn = document.getElementById('chat-send-btn');
  const sendIcon = document.getElementById('send-icon');
  const sendingIcon = document.getElementById('sending-icon');
  const chatInput = document.getElementById('chat-input');

  if (isLoading) {
    sendBtn.disabled = true;
    sendIcon.style.display = 'none';
    sendingIcon.style.display = 'inline';
    chatInput.disabled = true;
  } else {
    sendBtn.disabled = false;
    sendIcon.style.display = 'inline';
    sendingIcon.style.display = 'none';
    chatInput.disabled = false;
  }
}

/**
 * Send suggestion message
 */
function sendSuggestion(text) {
  document.getElementById('chat-input').value = text;
  sendChatMessage(new Event('submit'));
}

// ===== ACTIVITY FUNCTIONS =====

/**
 * Refresh activities display
 */
async function refreshActivities() {
  const container = document.getElementById('activities-container');

  try {
    const response = await fetch('/api/activities?limit=20');

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();

    if (data.success && data.activities.length > 0) {
      container.innerHTML = data.activities.map(activity => `
        <div class="activity-item">
          <div class="activity-icon">${activity.typeIcon} ${activity.statusIcon}</div>
          <div class="activity-content">
            <div class="activity-description">${activity.description}</div>
            <div class="activity-time">${activity.time}</div>
          </div>
        </div>
      `).join('');
    } else {
      container.innerHTML = `
        <div class="no-activities">
          <div class="no-activities-icon">📭</div>
          <p>No activities yet. Start chatting with the AI assistant!</p>
        </div>
      `;
    }

  } catch (error) {
    console.error('Failed to load activities:', error);
    container.innerHTML = `
      <div class="no-activities">
        <div class="no-activities-icon">⚠️</div>
        <p>Failed to load activities. Please try again.</p>
      </div>
    `;
  }
}

/**
 * Clear all activities
 */
async function clearActivities() {
  if (!confirm('Are you sure you want to clear all activities?')) {
    return;
  }

  try {
    const response = await fetch('/api/activities', {
      method: 'DELETE'
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    refreshActivities();
  } catch (error) {
    console.error('Failed to clear activities:', error);
    alert('Failed to clear activities. Please try again.');
  }
}

// Initialize activities on page load
document.addEventListener('DOMContentLoaded', () => {
  refreshActivities();
});

// Export for potential external use
if (typeof module !== 'undefined' && module.exports) {
  module.exports = AccountingDashboard;
}
