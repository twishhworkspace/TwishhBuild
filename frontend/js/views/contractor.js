/**
 * Contractor View Controller
 * Contractor Workspace: Submit Physical Hardcopy Bill Entry + Choose between Detailed L, B, H dimensions or Direct Total Area / Quantity,
 * Custom Measurement Units, Measurement Book (MB) Status Tracking, and Payment Ledger
 */

const contractorView = {
  // Preset units list
  unitsList: [
    { value: 'sqm', label: 'sqm (Square Meter)' },
    { value: 'sqft', label: 'sqft (Square Feet)' },
    { value: 'cum', label: 'cum (Cubic Meter)' },
    { value: 'cuft', label: 'cuft (Cubic Feet)' },
    { value: 'rmt', label: 'rmt (Running Meter)' },
    { value: 'rft', label: 'rft (Running Feet)' },
    { value: 'Point/flat', label: 'Point/flat' },
    { value: 'Nos', label: 'Nos (Units)' },
    { value: 'Brass', label: 'Brass (100 cuft)' },
    { value: 'MT', label: 'MT (Metric Tonne)' },
    { value: 'Kg', label: 'Kg (Kilogram)' },
    { value: 'Trips', label: 'Trips' },
    { value: 'Days', label: 'Days' },
    { value: 'LS', label: 'LS (Lumpsum)' },
    { value: 'custom', label: '➕ Custom Unit...' }
  ],

  // 1. Contractor Dashboard
  renderDashboard: async function() {
    const contentEl = document.getElementById('app-content');
    const titleEl = document.getElementById('page-title');
    const subtitleEl = document.getElementById('page-subtitle');
    const headerActions = document.getElementById('header-actions');

    titleEl.textContent = 'Contractor Billing & Measurement Portal';
    subtitleEl.textContent = `${app.currentUser.firm_name || app.currentUser.name} • Submit physical bill entries, itemized L×B×H or direct total area calculations, and track payments`;

    headerActions.innerHTML = `
      <div style="display: flex; gap: 8px;">
        <button class="btn btn-secondary btn-sm" onclick="contractorView.showUploadQuotationModal()">
          <span>📤</span> Upload Initial Quotation
        </button>
        <button class="btn btn-primary btn-sm" onclick="contractorView.showSubmitMeasurementModal()">
          <span>📄</span> Submit Physical Bill Entry
        </button>
      </div>
    `;

    const [woRes, msRes, billsRes] = await Promise.all([
      app.api(`/work-orders?contractorId=${app.currentUser.id}`),
      app.api(`/measurements?submittedBy=${app.currentUser.id}`),
      app.api(`/running-bills?contractorId=${app.currentUser.id}`)
    ]);

    const workOrders = woRes.data || [];
    const measurements = msRes.data || [];
    const bills = billsRes.data || [];

    const totalQuotation = workOrders.reduce((s, w) => s + w.quotation_total, 0);
    const totalBilled = bills.reduce((s, b) => s + b.basic_amount, 0);
    const totalPaid = bills.reduce((s, b) => s + (b.paid_amount || 0), 0);
    const totalOutstanding = totalQuotation - totalPaid;

    contentEl.innerHTML = `
      <!-- Contractor Firm Header Card -->
      <div class="card" style="background: linear-gradient(135deg, #0b132b 0%, #1c2541 100%); color: #fff; border: none; padding: 22px;">
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <div style="display: flex; align-items: center; gap: 16px;">
            <div style="width: 54px; height: 54px; border-radius: 12px; background: var(--primary); color: #0b132b; display: flex; align-items: center; justify-content: center; font-size: 28px;">
              🏗️
            </div>
            <div>
              <div style="font-size: 19px; font-weight: 800; color: #fff;">${app.currentUser.firm_name || app.currentUser.name}</div>
              <div style="font-size: 12px; color: #cbd5e1; margin-top: 2px;">
                Contractor Vendor ID: <strong>${app.currentUser.id}</strong> • GSTIN: <strong>${app.currentUser.gst_no || '27AABCB1234F1Z5'}</strong>
              </div>
            </div>
          </div>
          <button class="btn btn-primary btn-lg" onclick="contractorView.showSubmitMeasurementModal()">
            <span>📄</span> Submit Physical Bill Entry
          </button>
        </div>
      </div>

      <!-- KPI Grid -->
      <div class="stats-grid">
        <div class="stat-card blue">
          <div class="stat-content">
            <div class="stat-label">Assigned Work Orders</div>
            <div class="stat-value">${workOrders.length}</div>
            <div class="stat-subtitle">Total Contract Value: ${app.formatCurrency(totalQuotation)}</div>
          </div>
          <div class="stat-icon">📋</div>
        </div>

        <div class="stat-card amber">
          <div class="stat-content">
            <div class="stat-label">Submitted Physical Bills</div>
            <div class="stat-value">${measurements.length}</div>
            <div class="stat-subtitle">Total Claimed: ${app.formatCurrency(measurements.reduce((s, m) => s + m.total_amount, 0))}</div>
          </div>
          <div class="stat-icon">📄</div>
        </div>

        <div class="stat-card green">
          <div class="stat-content">
            <div class="stat-label">Payment Disbursed</div>
            <div class="stat-value">${app.formatCurrency(totalPaid)}</div>
            <div class="stat-subtitle">Cleared to Bank Account</div>
          </div>
          <div class="stat-icon">💳</div>
        </div>

        <div class="stat-card red">
          <div class="stat-content">
            <div class="stat-label">Remaining Contract Balance</div>
            <div class="stat-value">${app.formatCurrency(totalOutstanding)}</div>
            <div class="stat-subtitle">Unbilled / In Progress</div>
          </div>
          <div class="stat-icon">⏳</div>
        </div>
      </div>

      <!-- My Assigned Work Orders -->
      <div class="card">
        <div class="card-header">
          <div class="card-title">
            <span>📋</span> My Active Work Orders (${workOrders.length})
          </div>
        </div>
        <div class="card-body" style="padding: 0;">
          <div class="table-container" style="border: none;">
            <table class="data-table">
              <thead>
                <tr>
                  <th>WO Number</th>
                  <th>Project / Site</th>
                  <th>Work Category</th>
                  <th class="text-right">Contract Value</th>
                  <th class="text-right">Billed Amount</th>
                  <th class="text-right">Received</th>
                  <th class="text-center">Action</th>
                </tr>
              </thead>
              <tbody>
                ${workOrders.map(wo => `
                  <tr>
                    <td class="mono font-bold">${wo.wo_number}</td>
                    <td>
                      <div style="font-weight: 700;">${wo.project_name}</div>
                      <div style="font-size: 11px; color: var(--text-muted);">${wo.site_name}</div>
                    </td>
                    <td>
                      <div>${wo.work_type}</div>
                      <div style="font-size: 11px; color: var(--text-muted);">${wo.unit} @ ${app.formatCurrency(wo.rate)}</div>
                    </td>
                    <td class="text-right mono font-bold">${app.formatCurrency(wo.quotation_total)}</td>
                    <td class="text-right mono">${app.formatCurrency(wo.total_billed)}</td>
                    <td class="text-right mono font-bold" style="color: var(--success);">${app.formatCurrency(wo.total_paid)}</td>
                    <td class="text-center">
                      <div style="display: flex; gap: 5px; justify-content: center;">
                        <button class="btn btn-primary btn-sm" onclick="contractorView.showSubmitMeasurementModal('${wo.id}')">
                          <span>📄</span> Submit Bill
                        </button>
                        <button class="btn btn-secondary btn-sm" onclick="app.navigate('work-stages', { workOrderId: '${wo.id}' })" title="Update Work Stage %">
                          <span>🚀</span> Stages %
                        </button>
                        <button class="btn btn-secondary btn-sm" onclick="printsView.printCumulativeLedger('${wo.id}')" title="Print Cumulative Ledger">
                          <span>📑</span> Ledger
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

      <!-- Submitted Physical Bills & Measurement Book Entries -->
      <div class="card">
        <div class="card-header">
          <div class="card-title">
            <span>📄</span> My Submitted Physical Bills & MB Records (${measurements.length})
          </div>
          <button class="btn btn-secondary btn-sm" onclick="app.navigate('my-measurements')">View All</button>
        </div>
        <div class="card-body" style="padding: 0;">
          <div class="table-container" style="border: none;">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Physical Bill No</th>
                  <th>MB Number</th>
                  <th>Work Order</th>
                  <th class="text-right">Quantity / Area</th>
                  <th class="text-right">Physical Bill Amount</th>
                  <th>Status</th>
                  <th>Submission Date</th>
                  <th class="text-center">Action</th>
                </tr>
              </thead>
              <tbody>
                ${measurements.map(m => `
                  <tr>
                    <td class="mono font-bold" style="color: var(--primary-dark);">${m.physical_bill_no || 'RA-BILL'}</td>
                    <td class="mono">${m.mb_number}</td>
                    <td>${m.work_order_number || m.work_order_id}</td>
                    <td class="text-right mono font-bold">${m.total_quantity}</td>
                    <td class="text-right mono font-bold" style="color: var(--brand-blue); font-size: 13.5px;">${app.formatCurrency(m.physical_bill_amount || m.total_amount)}</td>
                    <td>
                      <span class="badge ${m.status === 'Approved' ? 'badge-success' : m.status === 'Submitted' ? 'badge-info' : m.status === 'Verified' ? 'badge-warning' : 'badge-neutral'}">
                        ${m.status}
                      </span>
                    </td>
                    <td class="mono">${app.formatDate(m.physical_bill_date || m.submitted_at)}</td>
                    <td class="text-center">
                      <button class="btn btn-secondary btn-sm" onclick="contractorView.showMeasurementDetailsModal('${m.id}')">
                        Inspect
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

  // 2. Measurement List View
  renderMeasurementsList: async function() {
    const contentEl = document.getElementById('app-content');
    const titleEl = document.getElementById('page-title');
    const subtitleEl = document.getElementById('page-subtitle');
    const headerActions = document.getElementById('header-actions');

    titleEl.textContent = 'Submitted Contractor Bills & MB Records';
    subtitleEl.textContent = 'All physical bills entered into the system with verified measurements, approvals, and status tracking';

    headerActions.innerHTML = `
      <button class="btn btn-primary btn-sm" onclick="contractorView.showSubmitMeasurementModal()">
        <span>📄</span> Submit Physical Bill Entry
      </button>
    `;

    const msRes = await app.api('/measurements');
    const list = msRes.data || [];

    contentEl.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div class="card-title">All Bill & MB Submissions (${list.length})</div>
        </div>
        <div class="card-body" style="padding: 0;">
          <div class="table-container" style="border: none;">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Physical Bill / MB No</th>
                  <th>Version</th>
                  <th>Submitter / Firm</th>
                  <th>Work Order / Scope</th>
                  <th class="text-right">Quantity / Area</th>
                  <th class="text-right">Physical Bill Amount</th>
                  <th>Status</th>
                  <th>Timestamp</th>
                  <th class="text-center">Action</th>
                </tr>
              </thead>
              <tbody>
                ${list.map(m => `
                  <tr>
                    <td>
                      <div class="mono font-bold" style="color: var(--primary-dark);">${m.physical_bill_no || m.mb_number}</div>
                      <div class="mono" style="font-size: 11px; color: var(--text-muted);">${m.mb_number}</div>
                    </td>
                    <td><span class="badge ${m.version_type === 'Engineer' ? 'badge-success' : 'badge-info'}">${m.version || m.version_type}</span></td>
                    <td>
                      <div style="font-weight: 700;">${m.submitter_name}</div>
                      <div style="font-size: 11px; color: var(--text-muted);">${m.firm_name || ''}</div>
                    </td>
                    <td>
                      <div>${m.work_type}</div>
                      <div style="font-size: 11px; color: var(--text-muted);">${m.work_order_number}</div>
                    </td>
                    <td class="text-right mono font-bold">${m.total_quantity}</td>
                    <td class="text-right mono font-bold" style="color: var(--brand-blue);">${app.formatCurrency(m.physical_bill_amount || m.total_amount)}</td>
                    <td>
                      <span class="badge ${m.status === 'Approved' ? 'badge-success' : m.status === 'Submitted' ? 'badge-info' : m.status === 'Verified' ? 'badge-warning' : 'badge-neutral'}">
                        ${m.status}
                      </span>
                    </td>
                    <td class="mono">${app.formatDate(m.physical_bill_date || m.submitted_at)}</td>
                    <td class="text-center">
                      <button class="btn btn-secondary btn-sm" onclick="contractorView.showMeasurementDetailsModal('${m.id}')">
                        Inspect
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

  // 3. Modal: Contractor Submits Physical Bill & Measurement Entry
  showSubmitMeasurementModal: async function(preselectWOId = null) {
    const woRes = await app.api('/work-orders');
    const workOrders = woRes.data || [];

    if (workOrders.length === 0) {
      app.showToast('No active work orders available', 'danger');
      return;
    }

    const nextBillNo = `RA-BILL-${String(Math.floor(Math.random() * 90) + 10)}`;
    const selectedWO = workOrders.find(w => w.id === preselectWOId) || workOrders[0];
    const defaultUnit = selectedWO.unit || 'sqm';

    const bodyHtml = `
      <form id="submit-measurement-form">
        
        <!-- SECTION 1: PHYSICAL BILL HEADER INFORMATION -->
        <div style="background: #fffdf5; border: 1px solid #fde68a; border-radius: 8px; padding: 16px; margin-bottom: 16px;">
          <div style="font-size: 13px; font-weight: 800; color: #92400e; margin-bottom: 10px; display: flex; align-items: center; gap: 6px;">
            <span>📄</span> 1. Contractor Physical Hardcopy Bill Information
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Select Assigned Work Order</label>
              <select class="form-control" id="mb-wo-select" onchange="contractorView.onWOChange(this.value)" required>
                ${workOrders.map(w => `<option value="${w.id}" data-rate="${w.rate}" data-unit="${w.unit}" ${w.id === (preselectWOId || selectedWO.id) ? 'selected' : ''}>${w.wo_number} - ${w.firm_name} (${w.work_type})</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Contractor Physical Bill No / Invoice Ref</label>
              <input type="text" class="form-control" id="mb-physical-bill-no" value="${nextBillNo}" placeholder="e.g. BE/2025-26/01 or RA-01" required>
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Physical Bill Date</label>
              <input type="date" class="form-control" id="mb-physical-bill-date" value="${new Date().toISOString().split('T')[0]}" required>
            </div>
            <div class="form-group">
              <label class="form-label">Physical Bill Amount Claimed (₹ Basic Amount)</label>
              <input type="number" step="any" class="form-control" id="mb-physical-bill-amount" value="450000" style="font-weight: 800; font-family: var(--font-mono); color: var(--brand-blue);" placeholder="e.g. 923066" required>
              <div style="font-size: 11px; color: var(--text-muted); margin-top: 3px;">The exact amount printed on your physical submitted hardcopy bill.</div>
            </div>
          </div>
        </div>

        <!-- SECTION 2: SUPPORTING MEASUREMENT BREAKDOWN (L×B×H OR DIRECT TOTAL AREA) -->
        <div style="margin-top: 14px; margin-bottom: 16px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; flex-wrap: wrap; gap: 10px;">
            <div>
              <label class="form-label" style="margin-bottom: 2px;">
                <span>📐</span> 2. Supporting Measurement Breakdown (Choose L×B×H or Direct Total Area)
              </label>
              <div style="font-size: 11.5px; color: var(--text-muted);">
                You can calculate quantities via <strong>L × B × H dimensions</strong>, or enter <strong>Direct Total Area / Quantity</strong> directly.
              </div>
            </div>

            <!-- Global Mode Switcher -->
            <div style="display: flex; gap: 10px; align-items: center;">
              <div class="mode-toggle-bar">
                <button type="button" class="mode-toggle-btn active" id="btn-mode-dim" onclick="contractorView.setGlobalMode('dimensions')">
                  <span>📐</span> Detailed L, B, H Dimensions
                </button>
                <button type="button" class="mode-toggle-btn" id="btn-mode-direct" onclick="contractorView.setGlobalMode('direct_area')">
                  <span>⚡</span> Direct Total Area / Quantity
                </button>
              </div>
              <button type="button" class="btn btn-secondary btn-sm" onclick="contractorView.addMBEntryRow('${defaultUnit}')">+ Add Row</button>
            </div>
          </div>

          <div class="table-container" style="border: 1px solid var(--border-color); border-radius: 8px; overflow-x: auto;">
            <table class="mb-grid-table" id="contractor-mb-table" style="font-size: 12px; width: 100%; min-width: 950px;">
              <thead>
                <tr>
                  <th style="width: 30px;" class="text-center">#</th>
                  <th style="width: 210px;">Particular / Work Item</th>
                  <th style="width: 175px;">Dimension Mode</th>
                  <th style="width: 140px;">Measurement Unit</th>
                  <th style="width: 65px;" class="col-dim-nos text-center">Nos</th>
                  <th style="width: 75px;" class="col-dim-l text-center">L (m/ft)</th>
                  <th style="width: 75px;" class="col-dim-b text-center">B (m/ft)</th>
                  <th style="width: 75px;" class="col-dim-d text-center">D / H (m/ft)</th>
                  <th style="width: 105px;" class="text-center">Total Area / Qty</th>
                  <th style="width: 85px;" class="text-center">Rate (₹)</th>
                  <th style="width: 115px; text-align: right;">Amount (₹)</th>
                  <th style="width: 35px;"></th>
                </tr>
              </thead>
              <tbody id="contractor-mb-tbody">
                <tr>
                  <td class="text-center font-bold">1</td>
                  <td><input type="text" class="mb-input c-particular" value="Wing A - 2BHK Flat 101-104 Toilet Waterproofing"></td>
                  <td>
                    <select class="mb-input c-format" onchange="contractorView.onFormatChange(this)">
                      <option value="2D" selected>L × B (Area - 2D)</option>
                      <option value="3D">L × B × H (Volume - 3D)</option>
                      <option value="1D">L (Linear Length - 1D)</option>
                      <option value="Direct_Area">Direct Total Area</option>
                      <option value="Direct_Qty">Direct Quantity (Count)</option>
                    </select>
                  </td>
                  <td>
                    <select class="mb-input c-unit-select" onchange="contractorView.onUnitChange(this)">
                      ${contractorView.renderUnitOptions('sqm')}
                    </select>
                    <input type="text" class="mb-input c-custom-unit" placeholder="Type custom unit..." style="display: none; margin-top: 4px;" oninput="contractorView.recalcMBTotals()">
                  </td>
                  <td class="col-dim-nos"><input type="number" step="any" class="mb-input c-nos text-center" value="4" oninput="contractorView.recalcMBRow(this)"></td>
                  <td class="col-dim-l"><input type="number" step="any" class="mb-input c-l text-center" value="5.0" placeholder="L" oninput="contractorView.recalcMBRow(this)"></td>
                  <td class="col-dim-b"><input type="number" step="any" class="mb-input c-b text-center" value="2.5" placeholder="B" oninput="contractorView.recalcMBRow(this)"></td>
                  <td class="col-dim-d"><input type="number" step="any" class="mb-input c-d text-center" value="" placeholder="-" disabled style="background: #f1f5f9; color: #94a3b8;" oninput="contractorView.recalcMBRow(this)"></td>
                  <td><input type="number" step="any" class="mb-input c-qty text-center font-bold" value="50.0" oninput="contractorView.onDirectQtyInput(this)"></td>
                  <td><input type="number" step="any" class="mb-input c-rate text-center" value="9000" oninput="contractorView.recalcMBRow(this)"></td>
                  <td class="text-right mono font-bold c-amount-cell" style="font-size: 13px;">₹4,50,000</td>
                  <td class="text-center"><button type="button" class="btn btn-danger btn-sm" style="padding: 3px 7px;" onclick="this.closest('tr').remove(); contractorView.recalcMBTotals();">✕</button></td>
                </tr>
              </tbody>
            </table>
          </div>

          <div style="background: #f8fafc; border: 1px solid var(--border-color); border-radius: 8px; padding: 12px 16px; margin-top: 10px; display: flex; justify-content: space-between; align-items: center;">
            <div style="font-weight: 700; color: var(--text-secondary);">Computed Measurement Total:</div>
            <div style="font-size: 17px; font-weight: 800; font-family: var(--font-mono); color: var(--brand-blue);" id="contractor-mb-grand-total">
              50.00 sqm (₹4,50,000)
            </div>
          </div>
        </div>

        <!-- SECTION 3: CONTRACTOR REMARKS -->
        <div class="form-group">
          <label class="form-label">Contractor Remarks & Hardcopy Bill Reference</label>
          <textarea class="form-control" id="contractor-mb-remarks" rows="2" placeholder="e.g. Physical hardcopy bill submitted to site office. Work completed and flood test passed.">Physical bill submitted on site. Work executed as per structural drawings. Ready for site engineer verification.</textarea>
        </div>
      </form>
    `;

    app.openModal('Submit Contractor Physical Bill & Measurement Entry', bodyHtml, 'Submit Bill Entry to System', async () => {
      const woId = document.getElementById('mb-wo-select').value;
      const physicalBillNo = document.getElementById('mb-physical-bill-no').value;
      const physicalBillDate = document.getElementById('mb-physical-bill-date').value;
      const physicalBillAmount = parseFloat(document.getElementById('mb-physical-bill-amount').value) || 0;
      const remarks = document.getElementById('contractor-mb-remarks').value;

      if (!physicalBillNo || physicalBillAmount <= 0) {
        app.showToast('Please enter physical bill number and claimed amount', 'danger');
        return;
      }

      const rows = document.querySelectorAll('#contractor-mb-tbody tr');
      const items = [];

      rows.forEach(tr => {
        const particular = tr.querySelector('.c-particular').value;
        const format = tr.querySelector('.c-format').value;
        const unitSelect = tr.querySelector('.c-unit-select').value;
        const customUnitInput = tr.querySelector('.c-custom-unit').value;
        const unit = unitSelect === 'custom' ? (customUnitInput || 'Units') : unitSelect;

        const nos = parseFloat(tr.querySelector('.c-nos').value) || 1;
        const l = parseFloat(tr.querySelector('.c-l').value) || 0;
        const b = parseFloat(tr.querySelector('.c-b').value) || 0;
        const d = parseFloat(tr.querySelector('.c-d').value) || 0;
        const qty = parseFloat(tr.querySelector('.c-qty').value) || 0;
        const rate = parseFloat(tr.querySelector('.c-rate').value) || 0;

        items.push({
          particular,
          dimension_format: format,
          unit: unit,
          nos,
          length: l,
          breadth: b,
          depth_height: d,
          quantity: qty,
          rate,
          amount: qty * rate
        });
      });

      const res = await app.api('/measurements', 'POST', {
        work_order_id: woId,
        submitted_by: app.currentUser.id,
        is_draft: false,
        physical_bill_no: physicalBillNo,
        physical_bill_date: physicalBillDate,
        physical_bill_amount: physicalBillAmount,
        remarks,
        items
      });

      if (res.success) {
        app.showToast(`Physical Bill ${physicalBillNo} (₹${physicalBillAmount.toLocaleString('en-IN')}) entered into system for on-site physical verification.`, 'success');
        app.closeModal();
        app.navigate('my-measurements');
      } else {
        app.showToast(res.message || 'Error submitting bill entry', 'danger');
      }
    }, 'modal-xl');

    contractorView.recalcMBTotals();
  },

  renderUnitOptions: function(selectedUnit = 'sqm') {
    return this.unitsList.map(u => `<option value="${u.value}" ${u.value === selectedUnit ? 'selected' : ''}>${u.label}</option>`).join('');
  },

  // Toggle between Detailed L, B, H Dimensions and Direct Total Area
  setGlobalMode: function(mode) {
    const btnDim = document.getElementById('btn-mode-dim');
    const btnDirect = document.getElementById('btn-mode-direct');
    const rows = document.querySelectorAll('#contractor-mb-tbody tr');

    if (mode === 'direct_area') {
      btnDirect.classList.add('active');
      btnDim.classList.remove('active');

      rows.forEach(tr => {
        const select = tr.querySelector('.c-format');
        select.value = 'Direct_Area';
        contractorView.onFormatChange(select);
      });
    } else {
      btnDim.classList.add('active');
      btnDirect.classList.remove('active');

      rows.forEach(tr => {
        const select = tr.querySelector('.c-format');
        select.value = '2D';
        contractorView.onFormatChange(select);
      });
    }
  },

  onFormatChange: function(selectEl) {
    const tr = selectEl.closest('tr');
    const format = selectEl.value;
    const nosInput = tr.querySelector('.c-nos');
    const lInput = tr.querySelector('.c-l');
    const bInput = tr.querySelector('.c-b');
    const dInput = tr.querySelector('.c-d');
    const qtyInput = tr.querySelector('.c-qty');

    if (format === '3D') {
      nosInput.disabled = false; nosInput.style.background = '#fff';
      lInput.disabled = false; lInput.style.background = '#fff'; lInput.style.color = 'inherit'; lInput.placeholder = 'L';
      bInput.disabled = false; bInput.style.background = '#fff'; bInput.style.color = 'inherit'; bInput.placeholder = 'B';
      dInput.disabled = false; dInput.style.background = '#fff'; dInput.style.color = 'inherit'; dInput.placeholder = 'D';
      qtyInput.readOnly = false;
    } else if (format === '2D') {
      nosInput.disabled = false; nosInput.style.background = '#fff';
      lInput.disabled = false; lInput.style.background = '#fff'; lInput.style.color = 'inherit'; lInput.placeholder = 'L';
      bInput.disabled = false; bInput.style.background = '#fff'; bInput.style.color = 'inherit'; bInput.placeholder = 'B';
      dInput.disabled = true; dInput.style.background = '#f1f5f9'; dInput.style.color = '#94a3b8'; dInput.value = ''; dInput.placeholder = '-';
      qtyInput.readOnly = false;
    } else if (format === '1D') {
      nosInput.disabled = false; nosInput.style.background = '#fff';
      lInput.disabled = false; lInput.style.background = '#fff'; lInput.style.color = 'inherit'; lInput.placeholder = 'L';
      bInput.disabled = true; bInput.style.background = '#f1f5f9'; bInput.style.color = '#94a3b8'; bInput.value = ''; bInput.placeholder = '-';
      dInput.disabled = true; dInput.style.background = '#f1f5f9'; dInput.style.color = '#94a3b8'; dInput.value = ''; dInput.placeholder = '-';
      qtyInput.readOnly = false;
    } else if (format === 'Direct_Area' || format === 'Direct_Qty') {
      nosInput.disabled = true; nosInput.style.background = '#f1f5f9'; nosInput.value = '';
      lInput.disabled = true; lInput.style.background = '#f1f5f9'; lInput.style.color = '#94a3b8'; lInput.value = ''; lInput.placeholder = 'Direct';
      bInput.disabled = true; bInput.style.background = '#f1f5f9'; bInput.style.color = '#94a3b8'; bInput.value = ''; bInput.placeholder = 'Area';
      dInput.disabled = true; dInput.style.background = '#f1f5f9'; dInput.style.color = '#94a3b8'; dInput.value = ''; dInput.placeholder = 'Mode';
      qtyInput.readOnly = false;
      qtyInput.focus();
    }

    contractorView.recalcMBRow(lInput);
  },

  onDirectQtyInput: function(qtyInputEl) {
    const tr = qtyInputEl.closest('tr');
    const qty = parseFloat(qtyInputEl.value) || 0;
    const rate = parseFloat(tr.querySelector('.c-rate').value) || 0;
    const amount = qty * rate;
    tr.querySelector('.c-amount-cell').textContent = app.formatCurrency(amount);
    contractorView.recalcMBTotals();
  },

  onUnitChange: function(selectEl) {
    const tr = selectEl.closest('tr');
    const customInput = tr.querySelector('.c-custom-unit');
    if (selectEl.value === 'custom') {
      customInput.style.display = 'block';
      customInput.focus();
    } else {
      customInput.style.display = 'none';
      customInput.value = '';
    }
    contractorView.recalcMBTotals();
  },

  addMBEntryRow: function(defaultUnit = 'sqm') {
    const tbody = document.getElementById('contractor-mb-tbody');
    const count = tbody.querySelectorAll('tr').length + 1;
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="text-center font-bold">${count}</td>
      <td><input type="text" class="mb-input c-particular" placeholder="e.g. 3BHK Toilet Waterproofing Flat 201-204"></td>
      <td>
        <select class="mb-input c-format" onchange="contractorView.onFormatChange(this)">
          <option value="2D" selected>L × B (Area - 2D)</option>
          <option value="3D">L × B × H (Volume - 3D)</option>
          <option value="1D">L (Linear Length - 1D)</option>
          <option value="Direct_Area">Direct Total Area</option>
          <option value="Direct_Qty">Direct Quantity (Count)</option>
        </select>
      </td>
      <td>
        <select class="mb-input c-unit-select" onchange="contractorView.onUnitChange(this)">
          ${contractorView.renderUnitOptions(defaultUnit)}
        </select>
        <input type="text" class="mb-input c-custom-unit" placeholder="Type custom unit..." style="display: none; margin-top: 4px;" oninput="contractorView.recalcMBTotals()">
      </td>
      <td class="col-dim-nos"><input type="number" step="any" class="mb-input c-nos text-center" value="4" oninput="contractorView.recalcMBRow(this)"></td>
      <td class="col-dim-l"><input type="number" step="any" class="mb-input c-l text-center" value="6.0" placeholder="L" oninput="contractorView.recalcMBRow(this)"></td>
      <td class="col-dim-b"><input type="number" step="any" class="mb-input c-b text-center" value="2.5" placeholder="B" oninput="contractorView.recalcMBRow(this)"></td>
      <td class="col-dim-d"><input type="number" step="any" class="mb-input c-d text-center" value="" placeholder="-" disabled style="background: #f1f5f9; color: #94a3b8;" oninput="contractorView.recalcMBRow(this)"></td>
      <td><input type="number" step="any" class="mb-input c-qty text-center font-bold" value="60.0" oninput="contractorView.onDirectQtyInput(this)"></td>
      <td><input type="number" step="any" class="mb-input c-rate text-center" value="9000" oninput="contractorView.recalcMBRow(this)"></td>
      <td class="text-right mono font-bold c-amount-cell" style="font-size: 13px;">₹5,40,000</td>
      <td class="text-center"><button type="button" class="btn btn-danger btn-sm" style="padding: 3px 7px;" onclick="this.closest('tr').remove(); contractorView.recalcMBTotals();">✕</button></td>
    `;
    tbody.appendChild(tr);
    this.recalcMBTotals();
  },

  recalcMBRow: function(inputEl) {
    const tr = inputEl.closest('tr');
    const format = tr.querySelector('.c-format').value;
    const nos = parseFloat(tr.querySelector('.c-nos').value) || 1;
    const l = parseFloat(tr.querySelector('.c-l').value) || 0;
    const b = parseFloat(tr.querySelector('.c-b').value) || 0;
    const d = parseFloat(tr.querySelector('.c-d').value) || 0;
    const rate = parseFloat(tr.querySelector('.c-rate').value) || 0;

    let qty = parseFloat(tr.querySelector('.c-qty').value) || 0;
    if (format === '3D') {
      if (l > 0 && b > 0 && d > 0) qty = nos * l * b * d;
      tr.querySelector('.c-qty').value = qty.toFixed(2);
    } else if (format === '2D') {
      if (l > 0 && b > 0) qty = nos * l * b;
      tr.querySelector('.c-qty').value = qty.toFixed(2);
    } else if (format === '1D') {
      if (l > 0) qty = nos * l;
      tr.querySelector('.c-qty').value = qty.toFixed(2);
    } else if (format === 'Direct_Area' || format === 'Direct_Qty') {
      // In direct mode, keep the user-typed quantity
    }

    const amount = qty * rate;
    tr.querySelector('.c-amount-cell').textContent = app.formatCurrency(amount);

    contractorView.recalcMBTotals();
  },

  recalcMBTotals: function() {
    const rows = document.querySelectorAll('#contractor-mb-tbody tr');
    let totalQty = 0;
    let totalAmt = 0;
    let mainUnit = 'units';

    rows.forEach(tr => {
      const qty = parseFloat(tr.querySelector('.c-qty').value) || 0;
      const rate = parseFloat(tr.querySelector('.c-rate').value) || 0;
      const unitSelect = tr.querySelector('.c-unit-select').value;
      const customUnit = tr.querySelector('.c-custom-unit').value;
      const unit = unitSelect === 'custom' ? (customUnit || 'units') : unitSelect;
      mainUnit = unit;

      const amt = qty * rate;
      totalQty += qty;
      totalAmt += amt;
      tr.querySelector('.c-amount-cell').textContent = app.formatCurrency(amt);
    });

    const grandEl = document.getElementById('contractor-mb-grand-total');
    if (grandEl) {
      grandEl.textContent = `${totalQty.toFixed(2)} ${mainUnit} (${app.formatCurrency(totalAmt)})`;
    }

    // Auto update physical bill amount input if matches
    const billAmtInput = document.getElementById('mb-physical-bill-amount');
    if (billAmtInput && totalAmt > 0) {
      billAmtInput.value = totalAmt;
    }
  },

  onWOChange: async function(woId) {
    const select = document.getElementById('mb-wo-select');
    const selectedOption = select.options[select.selectedIndex];
    const rate = parseFloat(selectedOption.getAttribute('data-rate')) || 0;
    const unit = selectedOption.getAttribute('data-unit') || 'sqm';

    const rows = document.querySelectorAll('#contractor-mb-tbody tr');
    rows.forEach(tr => {
      const rateInput = tr.querySelector('.c-rate');
      if (rateInput && rate > 0) rateInput.value = rate;
      const unitSelect = tr.querySelector('.c-unit-select');
      if (unitSelect) unitSelect.value = unit;
      contractorView.recalcMBRow(tr.querySelector('.c-nos'));
    });
  },

  showMeasurementDetailsModal: async function(msId) {
    const res = await app.api(`/measurements/${msId}`);
    if (!res.success) return;
    const m = res.data;

    const bodyHtml = `
      <div style="margin-bottom: 16px;">
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <div>
            <div style="font-size: 11px; text-transform: uppercase; color: var(--text-muted); font-weight: 700;">Physical Bill Reference</div>
            <h3 style="font-size: 18px; font-weight: 800; color: var(--primary-dark);">${m.physical_bill_no || m.mb_number}</h3>
            <div style="font-size: 12px; color: var(--text-muted);">${m.work_order ? m.work_order.wo_number : ''} • Submitter: ${m.submitter_name}</div>
          </div>
          <span class="badge ${m.status === 'Approved' ? 'badge-success' : 'badge-info'}">${m.status}</span>
        </div>
      </div>

      <div class="stats-grid" style="grid-template-columns: 1fr 1fr; margin-bottom: 16px;">
        <div class="stat-card blue" style="padding: 12px;">
          <div class="stat-label">Claimed Quantity / Area</div>
          <div class="stat-value" style="font-size: 16px;">${m.total_quantity}</div>
        </div>
        <div class="stat-card green" style="padding: 12px;">
          <div class="stat-label">Physical Bill Claim Amount</div>
          <div class="stat-value" style="font-size: 16px;">${app.formatCurrency(m.physical_bill_amount || m.total_amount)}</div>
        </div>
      </div>

      <div style="margin-bottom: 16px;">
        <div class="form-label">Supporting Measurement Breakdown</div>
        <table class="data-table" style="font-size: 12px;">
          <thead>
            <tr>
              <th>#</th>
              <th>Particular</th>
              <th>Dimension Mode</th>
              <th>Unit</th>
              <th>Nos</th>
              <th>Dimensions</th>
              <th class="text-right">Total Area / Qty</th>
              <th class="text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            ${(m.items || []).map((it, idx) => `
              <tr>
                <td>${idx + 1}</td>
                <td>${it.particular}</td>
                <td><span class="badge badge-info">${it.dimension_format || '2D'}</span></td>
                <td class="mono font-bold">${it.unit || 'sqm'}</td>
                <td>${it.nos || 1}</td>
                <td>${it.length ? `${it.length}${it.breadth ? ' × ' + it.breadth : ''}${it.depth_height ? ' × ' + it.depth_height : ''}` : 'Direct Total Area'}</td>
                <td class="text-right mono font-bold">${it.quantity}</td>
                <td class="text-right mono">${app.formatCurrency(it.amount)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;

    app.openModal(`Bill Details: ${m.physical_bill_no || m.mb_number}`, bodyHtml, null, null, 'modal-lg');
  },

  // Modal: Upload Initial Contractor Quotation / Bid (At the Start)
  showUploadQuotationModal: async function() {
    const prjRes = await app.api('/projects');
    const projects = prjRes.data || [];

    const bodyHtml = `
      <form id="quotation-upload-form">
        <div style="background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 12px 16px; margin-bottom: 16px;">
          <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: #92400e;">Step 1: Initial Baseline Quotation</div>
          <div style="font-size: 13px; color: var(--text-secondary); margin-top: 2px;">
            Submit your initial basic quotation and work scope. Once approved by Admin / Director, the official contract baseline and cumulative ledger will be initialized.
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Project / Construction Site *</label>
            <select class="form-control" id="quot-project-id" required>
              ${projects.map(p => `<option value="${p.id}">${p.code} - ${p.name} (${p.developer_name})</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Trade / Work Package Scope *</label>
            <input type="text" class="form-control" id="quot-work-type" placeholder="e.g. Waterproofing, Gypsum Plaster, RCC Concreting" value="Waterproofing & Chemical Coating" required>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Work Scope Technical Description</label>
          <textarea class="form-control" id="quot-description" rows="2" placeholder="Describe work scope, specifications, technical requirements...">Polymer modified cementitious coating, dual layer polyurethane membrane with 72-hour ponding test.</textarea>
        </div>

        <!-- Commercial Scope & Rate Breakdown -->
        <div style="background: #f8fafc; border: 1px solid var(--border-color); border-radius: 8px; padding: 14px; margin-bottom: 16px;">
          <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: var(--text-muted); margin-bottom: 10px;">Commercial Baseline Scope</div>
          <div style="display: grid; grid-template-columns: 1fr 1fr 1fr 1fr; gap: 12px;">
            <div class="form-group" style="margin-bottom: 0;">
              <label class="form-label" style="font-size: 11px;">Measurement Unit</label>
              <select class="form-control" id="quot-unit">
                <option value="sqm">sqm</option>
                <option value="sqft">sqft</option>
                <option value="cum">cum</option>
                <option value="cuft">cuft</option>
                <option value="Point/flat" selected>Point/flat</option>
                <option value="rmt">rmt</option>
                <option value="Nos">Nos</option>
                <option value="MT">MT</option>
              </select>
            </div>
            <div class="form-group" style="margin-bottom: 0;">
              <label class="form-label" style="font-size: 11px;">Estimated Qty / Scope</label>
              <input type="number" step="any" class="form-control mono text-center font-bold" id="quot-qty" value="235.25" oninput="contractorView.recalcQuotationTotal()">
            </div>
            <div class="form-group" style="margin-bottom: 0;">
              <label class="form-label" style="font-size: 11px;">Basic Rate (₹ / unit)</label>
              <input type="number" step="any" class="form-control mono text-center font-bold" id="quot-rate" value="9000" oninput="contractorView.recalcQuotationTotal()">
            </div>
            <div class="form-group" style="margin-bottom: 0;">
              <label class="form-label" style="font-size: 11px;">GST Applicable (%)</label>
              <input type="number" step="any" class="form-control mono text-center" id="quot-gst" value="18" oninput="contractorView.recalcQuotationTotal()">
            </div>
          </div>

          <div style="margin-top: 14px; padding-top: 10px; border-top: 1px dashed var(--border-color); display: flex; justify-content: space-between; align-items: center;">
            <div style="font-size: 12px; font-weight: 700; color: #1e293b;">Total Basic Quotation Amount:</div>
            <div style="font-size: 18px; font-weight: 900; font-family: var(--font-mono); color: var(--primary-dark);" id="quot-grand-display">
              ₹21,17,250 + GST
            </div>
          </div>
        </div>

        <!-- Execution Stages Breakdown -->
        <div class="form-group" style="margin-top: 18px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; flex-wrap: wrap; gap: 8px;">
            <div>
              <label class="form-label" style="margin-bottom: 2px;">
                <span>🚀</span> Define Work Execution Stages (% Milestones)
              </label>
              <div style="font-size: 11px; color: var(--text-muted);">These milestones will be physically verified by the site engineer as work progresses on site.</div>
            </div>
            <div style="display: flex; align-items: center; gap: 10px;">
              <span id="quot-stages-total-badge" class="badge badge-success" style="font-size: 11.5px; font-family: var(--font-mono); font-weight: 700;">
                Total: 100%
              </span>
              <button type="button" class="btn btn-secondary btn-sm" onclick="contractorView.addQuotationStageRow()">
                <span>➕</span> Add Stage Row
              </button>
            </div>
          </div>

          <div style="display: flex; flex-direction: column; gap: 8px; margin-top: 8px;" id="quot-stages-list">
            <div class="quot-stage-row" style="display: flex; gap: 8px; align-items: center;">
              <span class="quot-stage-label" style="font-weight: 700; font-size: 11px; width: 55px; color: var(--text-secondary);">Stage 1:</span>
              <input type="text" class="form-control form-control-sm quot-stage-name" value="Surface Preparation, Sunken Cleaning & Primer Coat" placeholder="Stage description..." style="flex: 1;">
              <input type="number" step="any" min="0" max="100" class="form-control form-control-sm text-center font-bold quot-stage-pct" value="25" style="width: 70px;" placeholder="%" oninput="contractorView.recalcQuotationStages()">
              <span style="font-size: 12px; font-weight: 700;">%</span>
              <button type="button" class="btn btn-danger btn-sm" style="padding: 4px 8px; font-size: 11px;" onclick="contractorView.removeQuotationStageRow(this)" title="Remove Stage">🗑️</button>
            </div>
            <div class="quot-stage-row" style="display: flex; gap: 8px; align-items: center;">
              <span class="quot-stage-label" style="font-weight: 700; font-size: 11px; width: 55px; color: var(--text-secondary);">Stage 2:</span>
              <input type="text" class="form-control form-control-sm quot-stage-name" value="2-Coat Liquid Polyurethane Waterproofing Application" placeholder="Stage description..." style="flex: 1;">
              <input type="number" step="any" min="0" max="100" class="form-control form-control-sm text-center font-bold quot-stage-pct" value="35" style="width: 70px;" placeholder="%" oninput="contractorView.recalcQuotationStages()">
              <span style="font-size: 12px; font-weight: 700;">%</span>
              <button type="button" class="btn btn-danger btn-sm" style="padding: 4px 8px; font-size: 11px;" onclick="contractorView.removeQuotationStageRow(this)" title="Remove Stage">🗑️</button>
            </div>
            <div class="quot-stage-row" style="display: flex; gap: 8px; align-items: center;">
              <span class="quot-stage-label" style="font-weight: 700; font-size: 11px; width: 55px; color: var(--text-secondary);">Stage 3:</span>
              <input type="text" class="form-control form-control-sm quot-stage-name" value="72-Hour Water Ponding & Flood Leakage Testing" placeholder="Stage description..." style="flex: 1;">
              <input type="number" step="any" min="0" max="100" class="form-control form-control-sm text-center font-bold quot-stage-pct" value="20" style="width: 70px;" placeholder="%" oninput="contractorView.recalcQuotationStages()">
              <span style="font-size: 12px; font-weight: 700;">%</span>
              <button type="button" class="btn btn-danger btn-sm" style="padding: 4px 8px; font-size: 11px;" onclick="contractorView.removeQuotationStageRow(this)" title="Remove Stage">🗑️</button>
            </div>
            <div class="quot-stage-row" style="display: flex; gap: 8px; align-items: center;">
              <span class="quot-stage-label" style="font-weight: 700; font-size: 11px; width: 55px; color: var(--text-secondary);">Stage 4:</span>
              <input type="text" class="form-control form-control-sm quot-stage-name" value="Protective Screed Concrete Layer & Handover" placeholder="Stage description..." style="flex: 1;">
              <input type="number" step="any" min="0" max="100" class="form-control form-control-sm text-center font-bold quot-stage-pct" value="20" style="width: 70px;" placeholder="%" oninput="contractorView.recalcQuotationStages()">
              <span style="font-size: 12px; font-weight: 700;">%</span>
              <button type="button" class="btn btn-danger btn-sm" style="padding: 4px 8px; font-size: 11px;" onclick="contractorView.removeQuotationStageRow(this)" title="Remove Stage">🗑️</button>
            </div>
          </div>
        </div>
      </form>
    `;

    app.openModal('Upload Initial Project Quotation / Bid', bodyHtml, 'Submit Quotation to Management', async () => {
      const projectId = document.getElementById('quot-project-id').value;
      const workType = document.getElementById('quot-work-type').value;
      const description = document.getElementById('quot-description').value;
      const unit = document.getElementById('quot-unit').value;
      const qty = parseFloat(document.getElementById('quot-qty').value) || 0;
      const rate = parseFloat(document.getElementById('quot-rate').value) || 0;
      const gstPct = parseFloat(document.getElementById('quot-gst').value) || 0;
      const quotationAmount = qty * rate;

      const stageRows = document.querySelectorAll('#quot-stages-list .quot-stage-row');
      const stages = [];
      let totalPct = 0;

      stageRows.forEach((r, idx) => {
        const name = r.querySelector('.quot-stage-name').value.trim();
        const pct = parseFloat(r.querySelector('.quot-stage-pct').value) || 0;
        if (name) {
          totalPct += pct;
          stages.push({
            stage_name: name,
            weightage_pct: pct
          });
        }
      });

      if (stages.length === 0) {
        app.showToast('Please add at least one work execution stage', 'danger');
        return;
      }

      const res = await app.api('/work-orders/quotation', 'POST', {
        project_id: projectId,
        contractor_id: app.currentUser.id,
        work_type: workType,
        description,
        unit,
        rate,
        estimated_qty: qty,
        quotation_amount: quotationAmount,
        gst_pct: gstPct,
        stages
      });

      if (res.success) {
        app.showToast(res.message, 'success');
        app.closeModal();
        contractorView.renderDashboard();
      } else {
        app.showToast(res.message || 'Error submitting quotation', 'danger');
      }
    }, 'modal-lg');

    contractorView.recalcQuotationTotal();
    contractorView.recalcQuotationStages();
  },

  addQuotationStageRow: function(name = '', pct = 20) {
    const listEl = document.getElementById('quot-stages-list');
    if (!listEl) return;

    const rowCount = listEl.querySelectorAll('.quot-stage-row').length + 1;
    const div = document.createElement('div');
    div.className = 'quot-stage-row';
    div.style.cssText = 'display: flex; gap: 8px; align-items: center;';
    div.innerHTML = `
      <span class="quot-stage-label" style="font-weight: 700; font-size: 11px; width: 55px; color: var(--text-secondary);">Stage ${rowCount}:</span>
      <input type="text" class="form-control form-control-sm quot-stage-name" value="${name}" placeholder="e.g. Stage description, milestone scope..." style="flex: 1;">
      <input type="number" step="any" min="0" max="100" class="form-control form-control-sm text-center font-bold quot-stage-pct" value="${pct}" style="width: 70px;" placeholder="%" oninput="contractorView.recalcQuotationStages()">
      <span style="font-size: 12px; font-weight: 700;">%</span>
      <button type="button" class="btn btn-danger btn-sm" style="padding: 4px 8px; font-size: 11px;" onclick="contractorView.removeQuotationStageRow(this)" title="Remove Stage">🗑️</button>
    `;
    listEl.appendChild(div);
    contractorView.reindexQuotationStages();
    contractorView.recalcQuotationStages();
  },

  removeQuotationStageRow: function(btn) {
    const row = btn.closest('.quot-stage-row');
    const listEl = document.getElementById('quot-stages-list');
    if (listEl && listEl.querySelectorAll('.quot-stage-row').length <= 1) {
      app.showToast('At least one execution stage is required', 'info');
      return;
    }
    if (row) {
      row.remove();
      contractorView.reindexQuotationStages();
      contractorView.recalcQuotationStages();
    }
  },

  reindexQuotationStages: function() {
    const rows = document.querySelectorAll('#quot-stages-list .quot-stage-row');
    rows.forEach((r, idx) => {
      const label = r.querySelector('.quot-stage-label');
      if (label) label.textContent = `Stage ${idx + 1}:`;
    });
  },

  recalcQuotationStages: function() {
    const rows = document.querySelectorAll('#quot-stages-list .quot-stage-row');
    let total = 0;
    rows.forEach(r => {
      total += parseFloat(r.querySelector('.quot-stage-pct').value) || 0;
    });

    const badge = document.getElementById('quot-stages-total-badge');
    if (badge) {
      badge.textContent = `Total: ${total.toFixed(0)}%`;
      if (Math.abs(total - 100) < 0.1) {
        badge.className = 'badge badge-success';
      } else {
        badge.className = 'badge badge-warning';
      }
    }
  },

  recalcQuotationTotal: function() {
    const qty = parseFloat(document.getElementById('quot-qty').value) || 0;
    const rate = parseFloat(document.getElementById('quot-rate').value) || 0;
    const gst = parseFloat(document.getElementById('quot-gst').value) || 0;
    const basic = qty * rate;
    const displayEl = document.getElementById('quot-grand-display');
    if (displayEl) {
      displayEl.textContent = `₹${basic.toLocaleString('en-IN')} + GST (${gst}%)`;
    }
  }
};
