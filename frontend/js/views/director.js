/**
 * Director / Accountant View Controller
 * Executive Approval Hub, Side-by-Side Variance Comparison Screen,
 * 4-Way Decision Hub (Approve Eng / Approve Contractor / Re-measure / Reject),
 * Auto-Generated Running Bills (RA Bills) with TDS & Payment Release
 */

const directorView = {
  // 1. Director Dashboard
  renderDashboard: async function() {
    const contentEl = document.getElementById('app-content');
    const titleEl = document.getElementById('page-title');
    const subtitleEl = document.getElementById('page-subtitle');
    const headerActions = document.getElementById('header-actions');

    titleEl.textContent = 'Director & Finance Approval Terminal';
    subtitleEl.textContent = `Executive review of measurement variances, contractor approvals, running bills, and payment vouchers`;

    headerActions.innerHTML = `
      <button class="btn btn-primary btn-sm" onclick="app.navigate('pending-approvals')">
        <span>⚖️</span> Pending Approvals Hub
      </button>
      <button class="btn btn-secondary btn-sm" onclick="app.navigate('running-bills')">
        <span>🧾</span> Running Bills Ledger
      </button>
    `;

    const [appRes, billsRes, payRes] = await Promise.all([
      app.api('/approvals/pending'),
      app.api('/running-bills'),
      app.api('/payments')
    ]);

    const pendingApprovals = appRes.data || [];
    const bills = billsRes.data || [];
    const payments = payRes.data || [];

    const totalBilled = bills.reduce((s, b) => s + b.basic_amount, 0);
    const totalTdsDeducted = bills.reduce((s, b) => s + (b.tds_amount || 0), 0);
    const totalPaid = payments.reduce((s, p) => s + p.amount, 0);
    const pendingPaymentBills = bills.filter(b => b.status === 'Generated' || b.status === 'Partially_Paid');
    const pendingPayoutAmount = pendingPaymentBills.reduce((s, b) => s + (b.net_payable - (b.paid_amount || 0)), 0);

    contentEl.innerHTML = `
      <!-- KPI Cards -->
      <div class="stats-grid">
        <div class="stat-card ${pendingApprovals.length > 0 ? 'red' : 'blue'}">
          <div class="stat-content">
            <div class="stat-label">Pending Approvals</div>
            <div class="stat-value" style="color: ${pendingApprovals.length > 0 ? 'var(--danger)' : 'var(--text-primary)'};">${pendingApprovals.length}</div>
            <div class="stat-subtitle">Variance Reports Awaiting Decision</div>
          </div>
          <div class="stat-icon">⚖️</div>
        </div>

        <div class="stat-card amber">
          <div class="stat-content">
            <div class="stat-label">Pending Payout Release</div>
            <div class="stat-value">${app.formatCurrency(pendingPayoutAmount)}</div>
            <div class="stat-subtitle">Across ${pendingPaymentBills.length} Approved RA Bills</div>
          </div>
          <div class="stat-icon">⏳</div>
        </div>

        <div class="stat-card green">
          <div class="stat-content">
            <div class="stat-label">Total Disbursed</div>
            <div class="stat-value">${app.formatCurrency(totalPaid)}</div>
            <div class="stat-subtitle">Total TDS Deducted: ${app.formatCurrency(totalTdsDeducted)}</div>
          </div>
          <div class="stat-icon">💸</div>
        </div>
      </div>

      <!-- Pending Approvals Alert Card -->
      ${pendingApprovals.length > 0 ? `
        <div class="card" style="border-left: 4px solid var(--danger); background: #fffdfb;">
          <div class="card-header" style="background: transparent;">
            <div class="card-title" style="color: var(--danger);">
              <span>🚨</span> ${pendingApprovals.length} Verified Measurement(s) Awaiting Approval & Bill Generation
            </div>
            <button class="btn btn-danger btn-sm" onclick="app.navigate('pending-approvals')">
              Review & Approve Now
            </button>
          </div>
          <div class="card-body" style="padding: 12px 20px;">
            <div style="font-size: 13px; color: var(--text-secondary);">
              Review side-by-side contractor vs engineer physical measurements, verify variance tolerances, and release auto-generated Running Bills.
            </div>
          </div>
        </div>
      ` : ''}

      <!-- Bills Waiting for Payment Release -->
      <div class="card">
        <div class="card-header">
          <div class="card-title">
            <span>🧾</span> Running Bills Waiting for Payment Release
          </div>
          <button class="btn btn-secondary btn-sm" onclick="app.navigate('running-bills')">View All RA Bills</button>
        </div>
        <div class="card-body" style="padding: 0;">
          <div class="table-container" style="border: none;">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Bill No</th>
                  <th>Contractor Firm</th>
                  <th>Work Scope</th>
                  <th class="text-right">Basic Amount</th>
                  <th class="text-right">TDS (1%)</th>
                  <th class="text-right">Net Payable</th>
                  <th class="text-right">Paid So Far</th>
                  <th class="text-center">Status</th>
                  <th class="text-center">Action</th>
                </tr>
              </thead>
              <tbody>
                ${pendingPaymentBills.length > 0 ? pendingPaymentBills.map(b => `
                  <tr>
                    <td class="mono font-bold">${b.bill_code}</td>
                    <td>
                      <div style="font-weight: 700;">${b.contractor_firm || b.particular}</div>
                      <div style="font-size: 11px; color: var(--text-muted);">${b.work_order_number}</div>
                    </td>
                    <td>${b.work_type}</td>
                    <td class="text-right mono font-bold">${app.formatCurrency(b.basic_amount)}</td>
                    <td class="text-right mono" style="color: #b45309;">-${app.formatCurrency(b.tds_amount)}</td>
                    <td class="text-right mono font-bold" style="color: var(--brand-blue);">${app.formatCurrency(b.net_payable)}</td>
                    <td class="text-right mono" style="color: var(--success);">${app.formatCurrency(b.paid_amount)}</td>
                    <td class="text-center">
                      <span class="badge ${b.status === 'Paid' ? 'badge-success' : b.status === 'Partially_Paid' ? 'badge-warning' : 'badge-danger'}">
                        ${b.status.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td class="text-center">
                      <button class="btn btn-success btn-sm" onclick="directorView.showReleasePaymentModal('${b.id}')">
                        <span>💳</span> Release Payment
                      </button>
                    </td>
                  </tr>
                `).join('') : `
                  <tr>
                    <td colspan="9" class="text-center" style="padding: 24px; color: var(--text-muted);">
                      ✅ No pending payments. All approved running bills are fully paid.
                    </td>
                  </tr>
                `}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  },

  // 2. Pending Approvals Queue
  renderPendingApprovals: async function() {
    const contentEl = document.getElementById('app-content');
    const titleEl = document.getElementById('page-title');
    const subtitleEl = document.getElementById('page-subtitle');
    const headerActions = document.getElementById('header-actions');

    titleEl.textContent = 'Pending Approvals & Variance Review';
    subtitleEl.textContent = 'Side-by-side inspection of contractor claimed quantities versus physical engineer verifications';

    headerActions.innerHTML = `
      <button class="btn btn-secondary btn-sm" onclick="directorView.renderDashboard()">
        <span>←</span> Back to Dashboard
      </button>
    `;

    const [appRes, woRes] = await Promise.all([
      app.api('/approvals/pending'),
      app.api('/work-orders')
    ]);

    const pendingList = appRes.data || [];
    const allWorkOrders = woRes.data || [];
    const pendingQuotations = allWorkOrders.filter(w => w.status === 'Pending_Approval' || w.quotation_status === 'Pending_Approval');

    contentEl.innerHTML = `
      <!-- 1. Initial Contractor Quotations Awaiting Approval -->
      ${pendingQuotations.length > 0 ? `
        <div class="card" style="border-left: 4px solid var(--primary); background: #fffdf5; margin-bottom: 20px;">
          <div class="card-header" style="background: transparent;">
            <div class="card-title" style="color: var(--primary-dark);">
              <span>📤</span> Initial Contractor Quotations Awaiting Management Approval (${pendingQuotations.length})
            </div>
          </div>
          <div class="card-body" style="padding: 0;">
            <div class="table-container" style="border: none;">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Quotation Ref</th>
                    <th>Contractor Firm</th>
                    <th>Project Site</th>
                    <th>Trade / Scope</th>
                    <th class="text-right">Baseline Quotation Total</th>
                    <th class="text-center">Status</th>
                    <th class="text-center">Action</th>
                  </tr>
                </thead>
                <tbody>
                  ${pendingQuotations.map(q => `
                    <tr>
                      <td class="mono font-bold" style="color: var(--primary-dark);">${q.wo_number}</td>
                      <td>
                        <div style="font-weight: 700;">${q.firm_name}</div>
                        <div style="font-size: 11px; color: var(--text-muted);">${q.description || ''}</div>
                      </td>
                      <td>${q.project_name}</td>
                      <td>${q.work_type} (${q.estimated_qty} ${q.unit})</td>
                      <td class="text-right mono font-bold" style="font-size: 14px; color: var(--brand-blue);">${app.formatCurrency(q.quotation_total)}</td>
                      <td class="text-center"><span class="badge badge-warning">Awaiting Approval</span></td>
                      <td class="text-center">
                        <div style="display: flex; gap: 6px; justify-content: center;">
                          <button class="btn btn-success btn-sm" onclick="adminView.showApproveQuotationModal('${q.id}')">
                            <span>✅</span> Approve & Initialize Ledger
                          </button>
                          <button class="btn btn-danger btn-sm" onclick="adminView.showRejectQuotationModal('${q.id}')">
                            <span>❌</span> Reject
                          </button>
                        </div>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ` : ''}

      <!-- 2. Verified Measurement Book Reviews -->
      <div class="card">
        <div class="card-header">
          <div class="card-title">
            <span>⚖️</span> Verified Measurements Awaiting Approval (${pendingList.length})
          </div>
        </div>
        <div class="card-body" style="padding: 0;">
          <div class="table-container" style="border: none;">
            <table class="data-table">
              <thead>
                <tr>
                  <th>MB Number</th>
                  <th>Contractor Firm</th>
                  <th>Work Order / Scope</th>
                  <th class="text-right" style="color: var(--brand-blue);">Contractor Qty</th>
                  <th class="text-right" style="color: var(--success);">Engineer Verified</th>
                  <th class="text-right">Rate</th>
                  <th class="text-right" style="color: var(--danger);">Quantity Diff</th>
                  <th class="text-right" style="color: var(--danger);">Amount Variance</th>
                  <th class="text-center">Decision Action</th>
                </tr>
              </thead>
              <tbody>
                ${pendingList.length > 0 ? pendingList.map(item => `
                  <tr>
                    <td class="mono font-bold">${item.mb_number}</td>
                    <td>
                      <div style="font-weight: 700;">${item.contractor_firm}</div>
                      <div style="font-size: 11px; color: var(--text-muted);">${item.project_name}</div>
                    </td>
                    <td>
                      <div>${item.work_type}</div>
                      <div style="font-size: 11px; color: var(--text-muted);">${item.work_order_number}</div>
                    </td>
                    <td class="text-right mono font-bold" style="color: var(--brand-blue);">${item.contractor_quantity}</td>
                    <td class="text-right mono font-bold" style="color: var(--success);">${item.engineer_quantity}</td>
                    <td class="text-right mono">${app.formatCurrency(item.rate)}</td>
                    <td class="text-right mono font-bold" style="color: ${item.quantity_diff !== 0 ? 'var(--danger)' : 'var(--success)'};">
                      ${item.quantity_diff > 0 ? '+' : ''}${item.quantity_diff}
                    </td>
                    <td class="text-right mono font-bold" style="color: ${item.amount_diff !== 0 ? 'var(--danger)' : 'var(--success)'};">
                      ${item.amount_diff > 0 ? '+' : ''}${app.formatCurrency(item.amount_diff)}
                    </td>
                    <td class="text-center">
                      <button class="btn btn-primary btn-sm" onclick="directorView.renderComparisonScreen('${item.contractor_measurement_id || item.engineer_measurement_id}')">
                        <span>🔍</span> Compare & Decide
                      </button>
                    </td>
                  </tr>
                `).join('') : `
                  <tr>
                    <td colspan="9" class="text-center" style="padding: 30px; color: var(--text-muted);">
                      ✅ All verified measurements have been reviewed and approved.
                    </td>
                  </tr>
                `}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  },

  // 3. Side-by-Side Comparison Screen (Core Requirement from Prompt)
  renderComparisonScreen: async function(measurementId) {
    const contentEl = document.getElementById('app-content');
    const titleEl = document.getElementById('page-title');
    const subtitleEl = document.getElementById('page-subtitle');
    const headerActions = document.getElementById('header-actions');

    titleEl.textContent = 'Side-by-Side Measurement Comparison';
    subtitleEl.textContent = 'Detailed variance breakdown, tolerance analysis, and one-click financial approval';

    headerActions.innerHTML = `
      <button class="btn btn-secondary btn-sm" onclick="app.navigate('pending-approvals')">
        <span>←</span> Back to Queue
      </button>
    `;

    const res = await app.api(`/measurements/compare/${measurementId}`);
    if (!res.success) {
      contentEl.innerHTML = `<div class="card"><div class="card-body">Error loading comparison: ${res.message}</div></div>`;
      return;
    }

    const d = res.data;
    const c = d.contractor;
    const e = d.engineer;
    const diff = d.difference;
    const items = d.item_comparisons || [];

    contentEl.innerHTML = `
      <!-- Comparison Hero Banner -->
      <div class="comparison-hero">
        <div style="display: flex; justify-content: space-between; align-items: flex-start;">
          <div>
            <div class="comparison-hero-title">
              <span>⚖️</span> ${d.work_order ? d.work_order.wo_number : ''} - ${d.work_order ? d.work_order.work_type : ''}
            </div>
            <div style="color: #cbd5e1; font-size: 13px; margin-top: 4px;">
              <strong>Project:</strong> ${d.project ? d.project.name : ''} | <strong>Contractor:</strong> ${d.work_order ? d.work_order.firm_name : ''}
            </div>
          </div>
          <div style="display: flex; gap: 10px;">
            <button class="btn btn-success btn-lg" onclick="directorView.showDecisionModal('${e.measurement.id}', 'Approve_Engineer_Qty')">
              <span>✅</span> Approve Engineer Quantity
            </button>
            <button class="btn btn-secondary btn-lg" style="background: #ffffff; color: #0b132b;" onclick="directorView.showDecisionModal('${e.measurement.id}', 'Approve_Contractor_Qty')">
              <span>📑</span> Approve Contractor Quantity
            </button>
          </div>
        </div>

        <!-- 2-Column Split Overview (Exact Prompt Match) -->
        <div class="comparison-split-grid">
          
          <!-- Contractor Column -->
          <div class="comparison-column-card contractor">
            <div class="comp-col-header">
              <div class="comp-col-title">
                <span>🏗️</span> Contractor Physical Bill Claim (V1)
              </div>
              <span class="badge badge-info">${c.measurement.physical_bill_no || 'V1 Submitted'}</span>
            </div>
            <div class="comp-stat-row">
              <span style="color: #cbd5e1;">Physical Bill No:</span>
              <span class="mono font-bold" style="color: #fef08a;">${c.measurement.physical_bill_no || 'RA-BILL-01'}</span>
            </div>
            <div class="comp-stat-row">
              <span style="color: #cbd5e1;">Physical Bill Date:</span>
              <span class="mono">${app.formatDate(c.measurement.physical_bill_date || c.measurement.submitted_at)}</span>
            </div>
            <div class="comp-stat-row">
              <span style="color: #cbd5e1;">Physical Claimed Qty:</span>
              <span class="mono font-bold" style="font-size: 15px; color: #93c5fd;">${c.quantity}</span>
            </div>
            <div class="comp-stat-row">
              <span style="color: #cbd5e1;">Agreed Rate:</span>
              <span class="mono">${app.formatCurrency(c.rate)}</span>
            </div>
            <div class="comp-stat-row">
              <span>Physical Bill Claim Amount:</span>
              <span class="mono font-bold" style="color: #60a5fa; font-size: 16px;">${app.formatCurrency(c.measurement.physical_bill_amount || c.amount)}</span>
            </div>
            <div style="margin-top: 10px; font-size: 12px; color: #94a3b8; font-style: italic;">
              "${c.measurement.remarks || 'Physical bill submitted on site'}"
            </div>
          </div>

          <!-- Engineer Column -->
          <div class="comparison-column-card engineer">
            <div class="comp-col-header">
              <div class="comp-col-title">
                <span>👷‍♂️</span> Engineer Physical Verification (V2)
              </div>
              <span class="badge badge-success">V2 Verified</span>
            </div>
            <div class="comp-stat-row">
              <span style="color: #cbd5e1;">Verifying Engineer:</span>
              <span style="font-weight: 600;">${e.user ? e.user.name : 'Site Engineer'}</span>
            </div>
            <div class="comp-stat-row">
              <span style="color: #cbd5e1;">Verified Quantity:</span>
              <span class="mono font-bold" style="font-size: 15px; color: #6ee7b7;">${e.quantity}</span>
            </div>
            <div class="comp-stat-row">
              <span style="color: #cbd5e1;">Rate:</span>
              <span class="mono">${app.formatCurrency(e.rate)}</span>
            </div>
            <div class="comp-stat-row">
              <span>Verified Amount:</span>
              <span class="mono font-bold" style="color: #34d399; font-size: 16px;">${app.formatCurrency(e.amount)}</span>
            </div>
            <div style="margin-top: 10px; font-size: 12px; color: #94a3b8; font-style: italic;">
              "${e.measurement.remarks || 'Physical on-site laser measurement'}"
            </div>
          </div>

        </div>

        <!-- Variance Summary Strip -->
        <div class="variance-summary-strip">
          <div style="display: flex; align-items: center; gap: 14px;">
            <span style="font-weight: 700; font-size: 13px;">Measurement Difference Summary:</span>
            <span class="variance-chip ${diff.is_exact_match ? 'match' : 'positive'}">
              ${diff.quantity > 0 ? '+' : ''}${diff.quantity} Qty Difference (${diff.variance_percentage}% Variance)
            </span>
            <span class="variance-chip ${diff.is_exact_match ? 'match' : 'positive'}">
              ${diff.amount > 0 ? '+' : ''}${app.formatCurrency(diff.amount)} Amount Variance
            </span>
          </div>

          <div style="display: flex; gap: 8px;">
            <button class="btn btn-warning btn-sm" onclick="directorView.showDecisionModal('${e.measurement.id}', 'Request_Remeasurement')">
              <span>🔄</span> Request Re-measurement
            </button>
            <button class="btn btn-danger btn-sm" onclick="directorView.showDecisionModal('${e.measurement.id}', 'Reject')">
              <span>❌</span> Reject
            </button>
          </div>
        </div>
      </div>

      <!-- Core Comparison Table (Side-by-Side Item Breakdown) -->
      <div class="card">
        <div class="card-header">
          <div class="card-title">
            <span>📊</span> Item-by-Item Physical Dimension Comparison
          </div>
        </div>
        <div class="card-body" style="padding: 0;">
          <div class="table-container" style="border: none;">
            <table class="data-table comparison-table">
              <thead>
                <tr>
                  <th rowspan="2" style="vertical-align: middle;">Particular</th>
                  <th colspan="3" class="th-contractor text-center">Contractor Submission</th>
                  <th colspan="3" class="th-engineer text-center">Engineer Verification</th>
                  <th colspan="2" class="th-diff text-center">Variance / Difference</th>
                </tr>
                <tr>
                  <th class="th-contractor">Dimensions (L×B×D)</th>
                  <th class="th-contractor text-right">Quantity</th>
                  <th class="th-contractor text-right">Amount (₹)</th>
                  <th class="th-engineer">Dimensions (L×B×D)</th>
                  <th class="th-engineer text-right">Verified Qty</th>
                  <th class="th-engineer text-right">Amount (₹)</th>
                  <th class="th-diff text-right">Qty Diff</th>
                  <th class="th-diff text-right">Amt Diff (₹)</th>
                </tr>
              </thead>
              <tbody>
                ${items.map(it => `
                  <tr>
                    <td>
                      <div style="font-weight: 700;">${it.particular}</div>
                      <div style="margin-top: 3px; display: flex; gap: 6px;">
                        <span class="badge badge-info" style="font-size: 10px;">${it.dimension_format || '3D'}</span>
                        <span class="badge badge-neutral" style="font-size: 10px;">${it.unit || 'units'}</span>
                      </div>
                    </td>
                    
                    <!-- Contractor -->
                    <td class="td-contractor mono" style="font-size: 12px;">${it.contractor.dimensions || '-'}</td>
                    <td class="td-contractor text-right mono font-bold">${it.contractor.quantity} ${it.unit || ''}</td>
                    <td class="td-contractor text-right mono">${app.formatCurrency(it.contractor.amount)}</td>

                    <!-- Engineer -->
                    <td class="td-engineer mono" style="font-size: 12px;">${it.engineer.dimensions || '-'}</td>
                    <td class="td-engineer text-right mono font-bold" style="color: var(--success);">${it.engineer.quantity} ${it.unit || ''}</td>
                    <td class="td-engineer text-right mono">${app.formatCurrency(it.engineer.amount)}</td>

                    <!-- Difference -->
                    <td class="td-diff text-right mono font-bold" style="color: ${it.difference.quantity !== 0 ? 'var(--danger)' : 'var(--success)'};">
                      ${it.difference.quantity > 0 ? '+' : ''}${it.difference.quantity} ${it.unit || ''}
                    </td>
                    <td class="td-diff text-right mono font-bold" style="color: ${it.difference.amount !== 0 ? 'var(--danger)' : 'var(--success)'};">
                      ${it.difference.amount > 0 ? '+' : ''}${app.formatCurrency(it.difference.amount)}
                    </td>
                  </tr>
                `).join('')}
              </tbody>
              <tfoot>
                <tr style="background: #f8fafc; font-weight: 800; font-size: 14px;">
                  <td>TOTAL SUMMARY</td>
                  <td class="td-contractor"></td>
                  <td class="td-contractor text-right mono font-bold">${c.quantity}</td>
                  <td class="td-contractor text-right mono font-bold">${app.formatCurrency(c.amount)}</td>
                  <td class="td-engineer"></td>
                  <td class="td-engineer text-right mono font-bold" style="color: var(--success);">${e.quantity}</td>
                  <td class="td-engineer text-right mono font-bold" style="color: var(--success);">${app.formatCurrency(e.amount)}</td>
                  <td class="td-diff text-right mono font-bold" style="color: var(--danger); font-size: 15px;">
                    ${diff.quantity > 0 ? '+' : ''}${diff.quantity}
                  </td>
                  <td class="td-diff text-right mono font-bold" style="color: var(--danger); font-size: 15px;">
                    ${diff.amount > 0 ? '+' : ''}${app.formatCurrency(diff.amount)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>
    `;
  },

  // 4. Decision Action Modal (Approve Engineer / Approve Contractor / Re-measure / Reject)
  showDecisionModal: async function(engineerMeasurementId, defaultDecision = 'Approve_Engineer_Qty') {
    const isApproval = defaultDecision.startsWith('Approve');

    // Fetch measurement and existing work order bills to see accumulated retention
    const [compRes, billsRes] = await Promise.all([
      app.api(`/measurements/compare/${engineerMeasurementId}`),
      app.api('/running-bills')
    ]);

    const compData = compRes.data || {};
    const woId = compData.contractor ? compData.contractor.work_order_id : null;
    const woBills = (billsRes.data || []).filter(b => b.work_order_id === woId);

    const pastRetentionAccumulated = woBills.reduce((s, b) => s + (b.retention_amount || 0), 0);
    const pastRetentionReleased = woBills.reduce((s, b) => s + (b.retention_released || 0), 0);
    const accumulatedRetention = Math.max(0, pastRetentionAccumulated - pastRetentionReleased);

    const bodyHtml = `
      <form id="decision-form">
        <div class="form-group">
          <label class="form-label">Decision Action</label>
          <select class="form-control font-bold" id="decision-action-select" onchange="directorView.toggleDecisionFields(this.value)">
            <option value="Approve_Engineer_Qty" ${defaultDecision === 'Approve_Engineer_Qty' ? 'selected' : ''}>✅ Approve Engineer Quantity (Recommended)</option>
            <option value="Approve_Contractor_Qty" ${defaultDecision === 'Approve_Contractor_Qty' ? 'selected' : ''}>📑 Approve Contractor Quantity</option>
            <option value="Request_Remeasurement" ${defaultDecision === 'Request_Remeasurement' ? 'selected' : ''}>🔄 Request Joint Re-measurement</option>
            <option value="Reject" ${defaultDecision === 'Reject' ? 'selected' : ''}>❌ Reject Submission</option>
          </select>
        </div>

        <div id="approval-financial-fields" style="display: ${isApproval ? 'block' : 'none'};">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">TDS Statutory Deduction Rate (%)</label>
              <input type="number" step="0.1" class="form-control" id="dec-tds-pct" value="1.0">
              <div style="font-size: 11px; color: var(--text-muted); margin-top: 4px;">Standard 1% TDS on basic civil works</div>
            </div>
            <div class="form-group">
              <label class="form-label">Retention Deduction Rate (%)</label>
              <input type="number" step="0.1" class="form-control" id="dec-ret-pct" value="0.0">
              <div style="font-size: 11px; color: var(--text-muted); margin-top: 4px;">Interim security deposit (e.g. 5%)</div>
            </div>
          </div>

          <!-- Material Deductions (Cement / Steel / Diesel Recovery) -->
          <div style="background: #f8fafc; border: 1px solid var(--border-color); border-radius: 8px; padding: 12px; margin-bottom: 14px;">
            <div style="font-weight: 800; font-size: 12.5px; color: #1e293b; margin-bottom: 8px;">
              💼 Material Deductions & Debit Notes (Developer-Supplied Material Recovery)
            </div>
            <div class="form-row" style="margin-bottom: 0;">
              <div class="form-group" style="flex: 1; margin-bottom: 0;">
                <label class="form-label">Material Deduction (₹)</label>
                <input type="number" step="1" class="form-control mono font-bold" id="dec-mat-ded" value="0" placeholder="0" style="color: #dc2626;">
              </div>
              <div class="form-group" style="flex: 2; margin-bottom: 0;">
                <label class="form-label">Deduction Particular / Debit Note Ref</label>
                <input type="text" class="form-control" id="dec-mat-part" placeholder="e.g. 50 Cement Bags @ ₹380 = ₹19,000 + 200L Diesel = ₹18,400">
              </div>
            </div>
          </div>

          <!-- Mobilization Advance Recovery -->
          <div style="background: #f8fafc; border: 1px solid var(--border-color); border-radius: 8px; padding: 12px; margin-bottom: 14px;">
            <div style="font-weight: 800; font-size: 12.5px; color: #1e293b; margin-bottom: 8px;">
              💸 Mobilization Advance Recovery
            </div>
            <div class="form-group" style="margin-bottom: 0;">
              <label class="form-label">Advance Recovery Deduction (₹)</label>
              <input type="number" step="1" class="form-control mono font-bold" id="dec-adv-rec" value="0" placeholder="0" style="color: #b45309;">
              <div style="font-size: 11px; color: var(--text-muted); margin-top: 4px;">Deducts from contractor payout towards advance repayment</div>
            </div>
          </div>

          <!-- Final Bill & DLP Retention Split Options -->
          <div style="background: #fffdf5; border: 1px solid #fde68a; border-radius: 8px; padding: 12px 14px; margin-bottom: 14px;">
            <label style="display: flex; align-items: flex-start; gap: 10px; cursor: pointer; margin-bottom: 0;">
              <input type="checkbox" id="dec-is-final-bill" style="margin-top: 3px; width: 16px; height: 16px;" onchange="directorView.onFinalBillToggle(this.checked, ${accumulatedRetention})">
              <div>
                <div style="font-weight: 800; font-size: 13px; color: #92400e;">
                  🏁 Mark as FINAL BILL (Clear & Release Retention)
                </div>
                <div style="font-size: 11.5px; color: var(--text-secondary); margin-top: 2px;">
                  Accumulated Retention Withheld on Previous Bills: <strong>${app.formatCurrency(accumulatedRetention)}</strong>.
                </div>
              </div>
            </label>

            <div id="final-bill-dlp-options" style="display: none; margin-top: 10px; padding-top: 10px; border-top: 1px dashed #fde68a;">
              <div style="font-weight: 700; font-size: 12px; color: #92400e; margin-bottom: 6px;">Choose Retention Release Schedule:</div>
              <div style="display: flex; gap: 14px; margin-bottom: 8px;">
                <label style="display: flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 600; cursor: pointer;">
                  <input type="radio" name="ret-release-mode" value="100_percent_handover" checked onchange="directorView.onDlpModeChange(this.value)">
                  100% Instant Release on Handover
                </label>
                <label style="display: flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 600; cursor: pointer;">
                  <input type="radio" name="ret-release-mode" value="50_50_dlp_split" onchange="directorView.onDlpModeChange(this.value)">
                  50% on Handover + 50% Post-DLP Warranty
                </label>
              </div>

              <div id="dlp-duration-box" style="display: none; background: #fff; border: 1px solid #e2e8f0; border-radius: 6px; padding: 8px 10px;">
                <label class="form-label" style="font-size: 11px;">Defect Liability Period (DLP Duration)</label>
                <select class="form-control form-control-sm font-bold" id="dec-dlp-months">
                  <option value="6">6 Months Warranty</option>
                  <option value="12" selected>12 Months Warranty (Standard 1 Year)</option>
                  <option value="24">24 Months Warranty (2 Years)</option>
                  <option value="60">60 Months Warranty (5 Years Waterproofing Guarantee)</option>
                </select>
                <div style="font-size: 10.5px; color: #64748b; margin-top: 3px;">Remaining 50% will be tracked under DLP warranties and released upon expiry.</div>
              </div>
            </div>
          </div>

          <div style="background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 8px; padding: 12px; margin-bottom: 16px;">
            <div style="font-weight: 700; color: #065f46; font-size: 13px;">⚡ Automated Running Bill Generation & Ledger Update:</div>
            <div style="font-size: 12px; color: #047857; margin-top: 2px;">
              Upon approval, a formal Running Bill (RA Bill) will be auto-generated with statutory TDS, retention, material recoveries, and posted immediately to the Cumulative Ledger.
            </div>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Director / Accountant Remarks & Justification</label>
          <textarea class="form-control" id="dec-remarks" rows="2" placeholder="Enter remarks...">${defaultDecision === 'Approve_Engineer_Qty' ? 'Approved based on physical laser measurement verification by Site Engineer.' : 'Review comments.'}</textarea>
        </div>
      </form>
    `;

    app.openModal('Executive Approval Decision & Bill Generation', bodyHtml, 'Execute Decision & Generate Bill', async () => {
      const decision = document.getElementById('decision-action-select').value;
      const tdsPct = document.getElementById('dec-tds-pct').value;
      const retPct = document.getElementById('dec-ret-pct').value;
      const isFinalBill = document.getElementById('dec-is-final-bill') ? document.getElementById('dec-is-final-bill').checked : false;
      const matDed = document.getElementById('dec-mat-ded') ? document.getElementById('dec-mat-ded').value : '0';
      const matPart = document.getElementById('dec-mat-part') ? document.getElementById('dec-mat-part').value : '';
      const advRec = document.getElementById('dec-adv-rec') ? document.getElementById('dec-adv-rec').value : '0';
      const retModeRadio = document.querySelector('input[name="ret-release-mode"]:checked');
      const retMode = retModeRadio ? retModeRadio.value : '100_percent_handover';
      const dlpMonths = document.getElementById('dec-dlp-months') ? document.getElementById('dec-dlp-months').value : '12';
      const remarks = document.getElementById('dec-remarks').value;

      const res = await app.api('/approvals/decide', 'POST', {
        engineer_measurement_id: engineerMeasurementId,
        decision,
        approved_by: app.currentUser.id,
        tds_pct: parseFloat(tdsPct) || 1.0,
        retention_pct: parseFloat(retPct) || 0.0,
        is_final_bill: isFinalBill,
        material_deduction_amount: parseFloat(matDed) || 0,
        material_deduction_particular: matPart,
        advance_recovery_amount: parseFloat(advRec) || 0,
        retention_release_mode: retMode,
        dlp_months: parseInt(dlpMonths, 10) || 12,
        remarks
      });

      if (res.success) {
        if (res.data.running_bill) {
          const b = res.data.running_bill;
          app.showToast(`Approved! Bill ${b.bill_code} generated for Net Payable ₹${b.net_payable.toLocaleString('en-IN')}${b.retention_released > 0 ? ` (Includes ₹${b.retention_released.toLocaleString('en-IN')} retention released)` : ''}`, 'success');
        } else {
          app.showToast(`Decision executed: ${decision.replace(/_/g, ' ')}`, 'info');
        }
        app.closeModal();
        app.navigate('running-bills');
      } else {
        app.showToast(res.message || 'Error processing decision', 'danger');
      }
    });
  },

  onFinalBillToggle: function(isFinal, accumulatedRetention) {
    const retInput = document.getElementById('dec-ret-pct');
    const dlpBox = document.getElementById('final-bill-dlp-options');
    if (isFinal) {
      if (retInput) {
        retInput.value = '0.0';
        retInput.disabled = true;
      }
      if (dlpBox) dlpBox.style.display = 'block';
      app.showToast(`Final bill selected: Total ${app.formatCurrency(accumulatedRetention)} retention available for release!`, 'info');
    } else {
      if (retInput) {
        retInput.disabled = false;
        retInput.value = '0.0';
      }
      if (dlpBox) dlpBox.style.display = 'none';
    }
  },

  onDlpModeChange: function(mode) {
    const box = document.getElementById('dlp-duration-box');
    if (box) {
      box.style.display = mode === '50_50_dlp_split' ? 'block' : 'none';
    }
  },

  toggleDecisionFields: function(decisionValue) {
    const fields = document.getElementById('approval-financial-fields');
    if (fields) {
      fields.style.display = decisionValue.startsWith('Approve') ? 'block' : 'none';
    }
  },

  // 5. Running Bills Ledger View
  renderRunningBills: async function() {
    const contentEl = document.getElementById('app-content');
    const titleEl = document.getElementById('page-title');
    const subtitleEl = document.getElementById('page-subtitle');
    const headerActions = document.getElementById('header-actions');

    titleEl.textContent = 'Running Bills (RA Bills) Ledger';
    subtitleEl.textContent = 'Progressive billing records, statutory TDS deductions, and outstanding contractor balances';

    headerActions.innerHTML = `
      <div style="display: flex; gap: 8px;">
        <button class="btn btn-secondary btn-sm" onclick="printsView.printCumulativeLedger('WO-001')">
          <span>📑</span> Print Cumulative Ledger
        </button>
        <button class="btn btn-primary btn-sm" onclick="printsView.exportLedgerCSV('WO-001')">
          <span>📊</span> Export to Excel / CSV
        </button>
      </div>
    `;

    const billsRes = await app.api('/running-bills');
    const bills = billsRes.data || [];

    contentEl.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div class="card-title">
            <span>🧾</span> All Generated Running Bills (${bills.length})
          </div>
        </div>
        <div class="card-body" style="padding: 0;">
          <div class="table-container" style="border: none;">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Bill No</th>
                  <th>Bill Date</th>
                  <th>Contractor Firm</th>
                  <th>Work Order / Scope</th>
                  <th class="text-right">Basic Amount</th>
                  <th class="text-right">Cumulative Bill</th>
                  <th class="text-right">TDS (1%)</th>
                  <th class="text-right">Retention</th>
                  <th class="text-right">Mat/Adv Ded</th>
                  <th class="text-right">Net Payable</th>
                  <th class="text-right">Paid Amount</th>
                  <th class="text-right">Balance Outstanding</th>
                  <th class="text-center">Status</th>
                  <th class="text-center">Action</th>
                </tr>
              </thead>
              <tbody>
                ${bills.map(b => `
                  <tr>
                    <td class="mono font-bold">${b.bill_code}</td>
                    <td class="mono">${app.formatDate(b.date)}</td>
                    <td>
                      <div style="font-weight: 700;">${b.contractor_firm || b.particular}</div>
                      <div style="font-size: 11px; color: var(--text-muted);">${b.project_name}</div>
                    </td>
                    <td>${b.work_type}</td>
                    <td class="text-right mono font-bold">${app.formatCurrency(b.basic_amount)}</td>
                    <td class="text-right mono" style="font-weight: 700; color: #1e40af;">${app.formatCurrency(b.cumulative_total_bill)}</td>
                    <td class="text-right mono" style="color: #b45309;">-${app.formatCurrency(b.tds_amount)}</td>
                    <td class="text-right mono font-bold" style="color: #92400e;">
                      ${b.retention_amount > 0 ? `-${app.formatCurrency(b.retention_amount)} (${b.retention_pct}%)` : (b.retention_released > 0 ? `+${app.formatCurrency(b.retention_released)} Rel` : '—')}
                    </td>
                    <td class="text-right mono" style="color: #dc2626;">
                      ${(b.material_deduction > 0 || b.advance_recovery > 0) ? `-${app.formatCurrency((b.material_deduction || 0) + (b.advance_recovery || 0))}` : '—'}
                    </td>
                    <td class="text-right mono font-bold" style="color: var(--brand-blue);">${app.formatCurrency(b.net_payable)}</td>
                    <td class="text-right mono font-bold" style="color: var(--success);">${app.formatCurrency(b.paid_amount)}</td>
                    <td class="text-right mono font-bold" style="color: var(--danger);">${app.formatCurrency(b.balance_outstanding)}</td>
                    <td class="text-center">
                      <span class="badge ${b.status === 'Paid' ? 'badge-success' : b.status === 'Partially_Paid' ? 'badge-warning' : 'badge-danger'}">
                        ${b.status.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td class="text-center">
                      <div style="display: flex; gap: 6px; justify-content: center;">
                        ${b.status !== 'Paid' ? `
                          <button class="btn btn-success btn-sm" onclick="directorView.showReleasePaymentModal('${b.id}')" title="Release Cheque / RTGS Payment">
                            <span>💳</span> Pay
                          </button>
                        ` : `
                          <button class="btn btn-secondary btn-sm" onclick="printsView.printPaymentVoucher('${b.id}')" title="Print Payment Voucher Receipt">
                            <span>🖨️</span> Voucher
                          </button>
                        `}
                        <button class="btn btn-secondary btn-sm" onclick="printsView.printCumulativeLedger('${b.work_order_id}')" title="Print Cumulative Ledger Sheet">
                          <span>📑</span> Ledger
                        </button>
                        <a href="/api/running-bills/ledger/${b.work_order_id}/export-csv" class="btn btn-sm" download title="Export Cumulative Ledger to Excel / CSV" style="padding: 4px 6px; text-decoration: none; border: 1px solid var(--border-color); background: #f8fafc;">
                          <span>📊</span>
                        </a>
                      </div>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  },

  // 6. Payments History View
  renderPayments: async function() {
    const contentEl = document.getElementById('app-content');
    const titleEl = document.getElementById('page-title');
    const subtitleEl = document.getElementById('page-subtitle');
    const headerActions = document.getElementById('header-actions');

    titleEl.textContent = 'Payment Disbursal Ledger & Vouchers';
    subtitleEl.textContent = 'Bank records, Cheque/UTR numbers, TDS deduction certificates, and cleared vouchers';

    const payRes = await app.api('/payments');
    const payments = payRes.data || [];

    contentEl.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div class="card-title">
            <span>💳</span> Cleared Payment Transactions (${payments.length})
          </div>
        </div>
        <div class="card-body" style="padding: 0;">
          <div class="table-container" style="border: none;">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Voucher No</th>
                  <th>Payment Date</th>
                  <th>Contractor Firm</th>
                  <th>Bill Ref</th>
                  <th>Payment Mode</th>
                  <th>Cheque / UTR No</th>
                  <th class="text-right">TDS Deducted</th>
                  <th class="text-right">Disbursed Amount</th>
                  <th class="text-center">Receipt</th>
                </tr>
              </thead>
              <tbody>
                ${payments.map(p => `
                  <tr>
                    <td class="mono font-bold">${p.voucher_no}</td>
                    <td class="mono">${app.formatDate(p.payment_date)}</td>
                    <td>
                      <div style="font-weight: 700;">${p.contractor_firm}</div>
                      <div style="font-size: 11px; color: var(--text-muted);">${p.project_name}</div>
                    </td>
                    <td><span class="badge badge-info">${p.bill_code}</span></td>
                    <td>${p.payment_mode}</td>
                    <td class="mono font-bold">${p.cheque_utr_no}</td>
                    <td class="text-right mono" style="color: #b45309;">${app.formatCurrency(p.tds_deducted)}</td>
                    <td class="text-right mono font-bold" style="color: var(--success); font-size: 14px;">${app.formatCurrency(p.amount)}</td>
                    <td class="text-center">
                      <button class="btn btn-secondary btn-sm" onclick="printsView.printPaymentVoucher('${p.running_bill_id}')">
                        <span>🖨️</span> Voucher
                      </button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  },

  // Modal: Release Payment (Supports Full & Partial Payments)
  showReleasePaymentModal: async function(runningBillId) {
    const billsRes = await app.api('/running-bills');
    const bill = (billsRes.data || []).find(b => b.id === runningBillId);
    if (!bill) return;

    const remainingNet = bill.net_payable - (bill.paid_amount || 0);

    const bodyHtml = `
      <form id="release-payment-form">
        <div style="background: #f8fafc; border: 1px solid var(--border-color); border-radius: 8px; padding: 14px; margin-bottom: 16px;">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <div>
              <div style="font-size: 11px; text-transform: uppercase; font-weight: 700; color: var(--text-muted);">Running Bill Reference</div>
              <div style="font-size: 16px; font-weight: 800; color: var(--text-primary);">${bill.bill_code} • ${bill.particular}</div>
              <div style="font-size: 12px; color: var(--text-secondary);">${bill.work_type} (${bill.work_order_number})</div>
            </div>
            <div style="text-align: right;">
              <div style="font-size: 11px; color: var(--text-muted);">Outstanding Net Payable:</div>
              <div style="font-size: 18px; font-weight: 800; font-family: var(--font-mono); color: var(--danger);">
                ${app.formatCurrency(remainingNet)}
              </div>
            </div>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Payment Amount (₹) - Partial or Full</label>
            <input type="number" class="form-control" id="pay-amount" value="${remainingNet}" max="${remainingNet}" required>
          </div>
          <div class="form-group">
            <label class="form-label">Payment Date</label>
            <input type="date" class="form-control" id="pay-date" value="${new Date().toISOString().split('T')[0]}" required>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Payment Mode</label>
            <select class="form-control" id="pay-mode">
              <option value="Cheque">Cheque (HDFC Bank)</option>
              <option value="NEFT/RTGS">NEFT / RTGS Bank Transfer</option>
              <option value="UPI">Corporate UPI</option>
              <option value="Cash">Cash Voucher</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Cheque / UTR / Reference No</label>
            <input type="text" class="form-control" id="pay-cheque-no" value="CHQ-${Math.floor(100000 + Math.random() * 900000)}" placeholder="e.g. CHQ-994102 or UTR2901928" required>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Issuing Bank Account</label>
          <input type="text" class="form-control" id="pay-bank-name" value="HDFC Bank Ltd (Current A/c 502000123456 - TWISHHBUILD DEVELOPERS)">
        </div>

        <div class="form-group">
          <label class="form-label">Payment Remarks & Voucher Narration</label>
          <textarea class="form-control" id="pay-remarks" rows="2">Payment released for ${bill.bill_code} after statutory TDS deduction.</textarea>
        </div>
      </form>
    `;

    app.openModal(`Release Payment: ${bill.bill_code}`, bodyHtml, 'Disburse & Generate Voucher', async () => {
      const amount = parseFloat(document.getElementById('pay-amount').value);
      const date = document.getElementById('pay-date').value;
      const mode = document.getElementById('pay-mode').value;
      const chequeNo = document.getElementById('pay-cheque-no').value;
      const bank = document.getElementById('pay-bank-name').value;
      const remarks = document.getElementById('pay-remarks').value;

      if (!amount || amount <= 0) {
        app.showToast('Please enter a valid payment amount', 'danger');
        return;
      }

      const res = await app.api('/payments', 'POST', {
        running_bill_id: bill.id,
        amount,
        payment_date: date,
        payment_mode: mode,
        cheque_utr_no: chequeNo,
        bank_name: bank,
        remarks,
        created_by: app.currentUser.id
      });

      if (res.success) {
        app.showToast(`Payment of ₹${amount.toLocaleString('en-IN')} released! Voucher ${res.data.payment.voucher_no} generated`, 'success');
        app.closeModal();
        directorView.renderRunningBills();
      } else {
        app.showToast(res.message || 'Error releasing payment', 'danger');
      }
    });
  },

  // 7. Defect Liability Period (DLP) & Retention Warranties Hub
  renderDlpWarranties: async function() {
    const contentEl = document.getElementById('app-content');
    const titleEl = document.getElementById('page-title');
    const subtitleEl = document.getElementById('page-subtitle');
    const headerActions = document.getElementById('header-actions');

    titleEl.textContent = 'Defect Liability Period (DLP) & Retention Warranties';
    subtitleEl.textContent = 'Post-handover warranty tracking and second-stage retention money release hub';
    headerActions.innerHTML = '';

    const dlpRes = await app.api('/running-bills/dlp/records');
    const records = dlpRes.data || [];

    contentEl.innerHTML = `
      <div class="card">
        <div class="card-header" style="display: flex; justify-content: space-between; align-items: center;">
          <div class="card-title">
            <span>🛡️</span> Active Contract Warranties & Post-DLP Retentions (${records.length})
          </div>
        </div>
        <div class="card-body" style="padding: 0;">
          <div class="table-container" style="border: none;">
            <table class="data-table">
              <thead>
                <tr>
                  <th>DLP ID</th>
                  <th>Contractor Firm</th>
                  <th>Project / Site</th>
                  <th>DLP Duration</th>
                  <th>Warranty Period</th>
                  <th class="text-right">Retention Held</th>
                  <th class="text-center">Warranty Status</th>
                  <th class="text-center">Action</th>
                </tr>
              </thead>
              <tbody>
                ${records.length > 0 ? records.map(d => `
                  <tr>
                    <td class="mono font-bold">${d.id}</td>
                    <td>
                      <div style="font-weight: 700;">${d.firm_name}</div>
                    </td>
                    <td>
                      <div style="font-weight: 600;">${d.project_name || 'Main Project'}</div>
                      <div style="font-size: 11px; color: var(--text-muted);">${d.site_name}</div>
                    </td>
                    <td><span class="badge badge-info">${d.dlp_months} Months</span></td>
                    <td class="mono" style="font-size: 12px;">
                      <div><strong>From:</strong> ${d.start_date}</div>
                      <div><strong>To:</strong> ${d.end_date}</div>
                    </td>
                    <td class="text-right mono font-bold" style="color: #92400e; font-size: 14px;">
                      ${app.formatCurrency(d.retention_held)}
                    </td>
                    <td class="text-center">
                      <span class="badge ${d.status === 'Released' ? 'badge-success' : 'badge-warning'}">
                        ${d.status === 'Released' ? 'Retention Released' : '🛡️ Active Warranty'}
                      </span>
                    </td>
                    <td class="text-center">
                      ${d.status !== 'Released' ? `
                        <button class="btn btn-success btn-sm" onclick="directorView.showReleaseDlpRetentionModal('${d.id}')">
                          <span>💸</span> Release 2nd Stage Retention
                        </button>
                      ` : `
                        <span style="font-size: 11px; color: var(--text-muted);">Voucher: ${d.release_voucher_no || 'DLP-VCH'}</span>
                      `}
                    </td>
                  </tr>
                `).join('') : `
                  <tr>
                    <td colspan="8" class="text-center" style="padding: 40px; color: var(--text-muted);">
                      No active DLP retention records yet. Complete a Final Bill with 50/50 DLP split to track warranties.
                    </td>
                  </tr>
                `}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  },

  // Modal: Release Post-DLP 2nd Stage Retention
  showReleaseDlpRetentionModal: async function(dlpId) {
    const dlpRes = await app.api('/running-bills/dlp/records');
    const dlp = (dlpRes.data || []).find(d => d.id === dlpId);
    if (!dlp) return;

    const bodyHtml = `
      <form id="release-dlp-form">
        <div style="background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 8px; padding: 12px; margin-bottom: 16px;">
          <div style="font-weight: 800; color: #065f46; font-size: 14px;">Release 2nd Stage Retention (${dlp.firm_name})</div>
          <div style="font-size: 12px; color: #047857; margin-top: 2px;">
            Warranty period of <strong>${dlp.dlp_months} months</strong> completed. Retention to be released: <strong style="font-size: 15px;">${app.formatCurrency(dlp.retention_held)}</strong>.
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Payment Mode</label>
            <select class="form-control" id="dlp-pay-mode">
              <option value="NEFT / RTGS Bank Transfer">NEFT / RTGS Bank Transfer</option>
              <option value="Cheque">Cheque (HDFC Bank)</option>
              <option value="Corporate UPI">Corporate UPI</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Cheque / UTR No</label>
            <input type="text" class="form-control mono font-bold" id="dlp-pay-utr" value="DLP-UTR-${Date.now()}" required>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Bank Account</label>
          <input type="text" class="form-control" id="dlp-pay-bank" value="HDFC Bank Ltd (Current A/c 502000123456 - TWISHHBUILD DEVELOPERS)">
        </div>

        <div class="form-group">
          <label class="form-label">Warranty Completion Remarks</label>
          <textarea class="form-control" id="dlp-pay-remarks" rows="2">Post-DLP 2nd Stage Retention released after successful warranty inspection with no defects reported.</textarea>
        </div>
      </form>
    `;

    app.openModal(`Release DLP Retention: ${dlp.firm_name}`, bodyHtml, 'Disburse & Complete Contract', async () => {
      const mode = document.getElementById('dlp-pay-mode').value;
      const utr = document.getElementById('dlp-pay-utr').value;
      const bank = document.getElementById('dlp-pay-bank').value;
      const remarks = document.getElementById('dlp-pay-remarks').value;

      const res = await app.api(`/running-bills/dlp/${dlpId}/release`, 'POST', {
        released_by: app.currentUser.id,
        payment_mode: mode,
        cheque_utr_no: utr,
        bank_name: bank,
        remarks
      });

      if (res.success) {
        app.showToast(res.message, 'success');
        app.closeModal();
        directorView.renderDlpWarranties();
      } else {
        app.showToast(res.message || 'Error releasing DLP retention', 'danger');
      }
    });
  }
};
