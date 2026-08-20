/**
 * Engineer View Controller
 * Site Operations: Assigned Projects, Review Contractor Submissions,
 * Physical On-Site Verification Entry (V2), and Physical Quantity Variance Computation
 * 
 * NOTE: Commercial rates and financial amounts are strictly hidden from the Site Engineer.
 * The Engineer's scope is purely physical on-site measurements and quality verification.
 */

const engineerView = {
  // 1. Engineer Dashboard
  renderDashboard: async function() {
    const contentEl = document.getElementById('app-content');
    const titleEl = document.getElementById('page-title');
    const subtitleEl = document.getElementById('page-subtitle');
    const headerActions = document.getElementById('header-actions');

    titleEl.textContent = 'Site Engineer Operations Hub';
    subtitleEl.textContent = `Welcome, ${app.currentUser.name} • Physical on-site measurement verification & quality assurance`;

    headerActions.innerHTML = `
      <div style="display: flex; gap: 8px;">
        <button class="btn btn-secondary btn-sm" onclick="app.navigate('work-stages')">
          <span>🚀</span> Work Stage % Verification
        </button>
        <button class="btn btn-primary btn-sm" onclick="app.navigate('pending-reviews')">
          <span>🔍</span> Pending MB Submissions
        </button>
      </div>
    `;

    // Fetch engineer data
    const [prjRes, msPendingRes, msAllRes, stagesRes] = await Promise.all([
      app.api(`/projects?userId=${app.currentUser.id}&roleCode=engineer`),
      app.api('/measurements?status=Submitted&versionType=Contractor'),
      app.api('/measurements?versionType=Engineer'),
      app.api('/work-stages')
    ]);

    const projects = prjRes.data || [];
    const pendingSubmissions = msPendingRes.data || [];
    const verifiedHistory = msAllRes.data || [];
    const stages = stagesRes.data || [];
    const pendingStages = stages.filter(s => (s.contractor_claimed_pct || 0) > (s.engineer_verified_pct || 0));

    contentEl.innerHTML = `
      <!-- KPI Grid -->
      <div class="stats-grid">
        <div class="stat-card blue">
          <div class="stat-content">
            <div class="stat-label">Assigned Projects</div>
            <div class="stat-value">${projects.length}</div>
            <div class="stat-subtitle">Active Supervised Construction Sites</div>
          </div>
          <div class="stat-icon">🏗️</div>
        </div>

        <div class="stat-card amber">
          <div class="stat-content">
            <div class="stat-label">Pending MB Reviews</div>
            <div class="stat-value" style="color: var(--danger);">${pendingSubmissions.length}</div>
            <div class="stat-subtitle">Contractor Submissions Awaiting Laser Check</div>
          </div>
          <div class="stat-icon">🔍</div>
        </div>

        <div class="stat-card blue">
          <div class="stat-content">
            <div class="stat-label">Pending Stage % Checks</div>
            <div class="stat-value" style="color: var(--brand-blue);">${pendingStages.length}</div>
            <div class="stat-subtitle">Work Stages Awaiting % Verification</div>
          </div>
          <div class="stat-icon">🚀</div>
        </div>

        <div class="stat-card green">
          <div class="stat-content">
            <div class="stat-label">Verified MB Records</div>
            <div class="stat-value">${verifiedHistory.length}</div>
            <div class="stat-subtitle">Submitted for Director Approval</div>
          </div>
          <div class="stat-icon">✅</div>
        </div>
      </div>

      <!-- Pending Reviews Action Banner -->
      ${pendingSubmissions.length > 0 ? `
        <div class="card" style="border-left: 4px solid var(--primary); background: #fffdf5;">
          <div class="card-header" style="background: transparent;">
            <div class="card-title" style="color: var(--primary-dark);">
              <span>⚠️</span> Action Required: ${pendingSubmissions.length} Contractor Measurement(s) Pending Physical Site Verification
            </div>
            <button class="btn btn-primary btn-sm" onclick="app.navigate('pending-reviews')">
              Open Review Queue
            </button>
          </div>
          <div class="card-body" style="padding: 12px 20px;">
            <div style="font-size: 13px; color: var(--text-secondary);">
              Contractor measurements must be physically inspected and verified with laser tape on site before running bills can be generated.
            </div>
          </div>
        </div>
      ` : ''}

      <!-- Assigned Projects Table -->
      <div class="card">
        <div class="card-header">
          <div class="card-title">
            <span>🏢</span> Assigned Sites & Supervised Work Orders
          </div>
        </div>
        <div class="card-body" style="padding: 0;">
          <div class="table-container" style="border: none;">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Project Code</th>
                  <th>Project Name & Client</th>
                  <th>Site Location</th>
                  <th class="text-center">Status</th>
                  <th class="text-center">Action</th>
                </tr>
              </thead>
              <tbody>
                ${projects.map(p => `
                  <tr>
                    <td class="mono font-bold">${p.code}</td>
                    <td>
                      <div style="font-weight: 700;">${p.name}</div>
                      <div style="font-size: 11px; color: var(--text-muted);">${p.developer_name} • ${p.client_name}</div>
                    </td>
                    <td>${p.location}</td>
                    <td class="text-center"><span class="badge badge-success">${p.status}</span></td>
                    <td class="text-center">
                      <button class="btn btn-secondary btn-sm" onclick="adminView.showProjectDetailsModal('${p.id}')">
                        Inspect Site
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

  // 2. Pending Contractor Submissions List (No Rates/Amounts)
  renderPendingSubmissions: async function() {
    const contentEl = document.getElementById('app-content');
    const titleEl = document.getElementById('page-title');
    const subtitleEl = document.getElementById('page-subtitle');
    const headerActions = document.getElementById('header-actions');

    titleEl.textContent = 'Contractor Measurement Reviews';
    subtitleEl.textContent = 'Inspect contractor claims, conduct physical site verification, and create separate immutable V2 verification records';

    headerActions.innerHTML = `
      <button class="btn btn-secondary btn-sm" onclick="engineerView.renderDashboard()">
        <span>←</span> Back to Dashboard
      </button>
    `;

    const msRes = await app.api('/measurements?status=Submitted&versionType=Contractor');
    const pendingList = msRes.data || [];

    contentEl.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div class="card-title">
            <span>🔍</span> Contractor Submissions Awaiting Verification (${pendingList.length})
          </div>
        </div>
        <div class="card-body" style="padding: 0;">
          <div class="table-container" style="border: none;">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Physical Bill Ref</th>
                  <th>MB Number</th>
                  <th>Contractor Firm</th>
                  <th>Project / Site</th>
                  <th>Work Scope</th>
                  <th class="text-right">Claimed Quantity / Area</th>
                  <th>Submitted At</th>
                  <th class="text-center">Physical Verification</th>
                </tr>
              </thead>
              <tbody>
                ${pendingList.length > 0 ? pendingList.map(m => `
                  <tr>
                    <td class="mono font-bold" style="color: var(--primary-dark);">${m.physical_bill_no || 'RA-BILL'}</td>
                    <td class="mono">${m.mb_number}</td>
                    <td>
                      <div style="font-weight: 700;">${m.firm_name || m.submitter_name}</div>
                    </td>
                    <td>
                      <div style="font-weight: 600;">${m.project_name}</div>
                    </td>
                    <td>${m.work_type}</td>
                    <td class="text-right mono font-bold" style="color: var(--brand-blue);">${m.total_quantity} ${m.unit || 'units'}</td>
                    <td class="mono">${app.formatDate(m.submitted_at)}</td>
                    <td class="text-center">
                      <button class="btn btn-primary btn-sm" onclick="engineerView.showVerificationModal('${m.id}')">
                        <span>📐</span> Verify On Site
                      </button>
                    </td>
                  </tr>
                `).join('') : `
                  <tr>
                    <td colspan="8" class="text-center" style="padding: 30px; color: var(--text-muted);">
                      ✅ All contractor submissions have been verified. No pending items in queue.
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

  // 3. Physical Verification Modal (Rates & Amounts Completely Hidden from Engineer)
  showVerificationModal: async function(measurementId) {
    const res = await app.api(`/measurements/${measurementId}`);
    if (!res.success) return;
    const m = res.data;
    const items = m.items || [];
    const mainUnit = (items[0] && items[0].unit) || m.unit || 'sqm';

    const bodyHtml = `
      <div style="background: #fffdf5; border: 1px solid #fde68a; border-radius: 8px; padding: 14px; margin-bottom: 16px;">
        <div style="display: flex; justify-content: space-between; align-items: flex-start;">
          <div>
            <div style="font-size: 11px; text-transform: uppercase; font-weight: 700; color: #92400e;">Original Contractor Physical Bill Submission (Immutable V1)</div>
            <div style="font-size: 16px; font-weight: 800; color: var(--text-primary); margin-top: 2px;">
              Bill Ref: <span style="color: var(--primary-dark);">${m.physical_bill_no || 'RA-BILL'}</span> • MB: ${m.mb_number}
            </div>
            <div style="font-size: 12px; color: var(--text-secondary); margin-top: 2px;">
              <strong>Firm:</strong> ${m.work_order ? m.work_order.firm_name : m.submitter_name} | <strong>Work Order:</strong> ${m.work_order ? m.work_order.wo_number : ''}
            </div>
          </div>
          <div style="text-align: right;">
            <div style="font-size: 11px; color: #92400e; font-weight: 700;">Contractor Claimed Quantity / Area:</div>
            <div style="font-size: 18px; font-weight: 800; font-family: var(--font-mono); color: var(--brand-blue);" id="eng-contractor-claimed-total" data-claimed="${m.total_quantity}">
              ${m.total_quantity} ${mainUnit}
            </div>
          </div>
        </div>

        <div style="margin-top: 10px; padding-top: 8px; border-top: 1px dashed #fde68a; font-size: 12px; color: var(--text-secondary);">
          <strong>Contractor Hardcopy Notes:</strong> "${m.remarks || 'Physical bill submitted to site office.'}"
        </div>
      </div>

      <!-- Engineer Physical Verification Entry Grid (No Rates, Pure Measurements) -->
      <div style="margin-bottom: 16px;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; flex-wrap: wrap; gap: 10px;">
          <div>
            <label class="form-label" style="margin-bottom: 2px; color: var(--success);">
              <span>👷‍♂️</span> Enter Physical Verified Dimensions (Choose L×B×H or Direct Total Area)
            </label>
            <div style="font-size: 11.5px; color: var(--text-muted);">Perform on-site laser verification. Contractor submission data remains locked and untouched.</div>
          </div>

          <!-- Global Mode Switcher -->
          <div class="mode-toggle-bar">
            <button type="button" class="mode-toggle-btn active" id="eng-btn-mode-dim" onclick="engineerView.setGlobalMode('dimensions')">
              <span>📐</span> Detailed L, B, H Dimensions
            </button>
            <button type="button" class="mode-toggle-btn" id="eng-btn-mode-direct" onclick="engineerView.setGlobalMode('direct_area')">
              <span>⚡</span> Direct Total Area / Quantity
            </button>
          </div>
        </div>

        <div class="table-container" style="border: 1px solid var(--border-color); border-radius: 8px; overflow-x: auto;">
          <table class="mb-grid-table" id="eng-verification-table" style="font-size: 12px; width: 100%; min-width: 850px;">
            <thead>
              <tr>
                <th style="width: 30px;" class="text-center">#</th>
                <th style="width: 240px;">Particular / Description</th>
                <th style="width: 190px;">Dimension Mode</th>
                <th style="width: 130px;">Unit</th>
                <th style="width: 65px;" class="text-center">Nos</th>
                <th style="width: 75px;" class="text-center">L (m/ft)</th>
                <th style="width: 75px;" class="text-center">B (m/ft)</th>
                <th style="width: 75px;" class="text-center">D / H (m/ft)</th>
                <th style="width: 130px;" class="text-center">Verified Area / Qty</th>
              </tr>
            </thead>
            <tbody id="eng-verify-tbody">
              ${items.map((it, idx) => {
                const fmt = it.dimension_format || '2D';
                const unit = it.unit || 'sqm';
                const is2D = fmt === '2D';
                const is1D = fmt === '1D';
                const isDirect = fmt === 'Direct_Area' || fmt === 'Direct_Qty' || fmt === 'Count';

                return `
                <tr data-item-id="${it.id}">
                  <td class="text-center font-bold">${idx + 1}</td>
                  <td>
                    <input type="text" class="mb-input eng-particular" value="${it.particular}">
                  </td>
                  <td>
                    <select class="mb-input eng-format" onchange="engineerView.onFormatChange(this)">
                      <option value="2D" ${fmt === '2D' ? 'selected' : ''}>L × B (Area - 2D)</option>
                      <option value="3D" ${fmt === '3D' ? 'selected' : ''}>L × B × H (Volume - 3D)</option>
                      <option value="1D" ${fmt === '1D' ? 'selected' : ''}>L (Linear Length - 1D)</option>
                      <option value="Direct_Area" ${fmt === 'Direct_Area' ? 'selected' : ''}>Direct Total Area</option>
                      <option value="Direct_Qty" ${fmt === 'Direct_Qty' || fmt === 'Count' ? 'selected' : ''}>Direct Quantity (Count)</option>
                    </select>
                  </td>
                  <td>
                    <select class="mb-input eng-unit">
                      <option value="${unit}" selected>${unit}</option>
                      <option value="sqm">sqm</option>
                      <option value="sqft">sqft</option>
                      <option value="cum">cum</option>
                      <option value="cuft">cuft</option>
                      <option value="rmt">rmt</option>
                      <option value="rft">rft</option>
                      <option value="Point/flat">Point/flat</option>
                      <option value="Nos">Nos</option>
                      <option value="MT">MT</option>
                      <option value="Kg">Kg</option>
                    </select>
                  </td>
                  <td>
                    <input type="number" step="any" class="mb-input eng-nos text-center" value="${it.nos || 1}" ${isDirect ? 'disabled style="background: #f1f5f9;"' : ''} oninput="engineerView.recalcVerifyRow(this)">
                  </td>
                  <td>
                    <input type="number" step="any" class="mb-input eng-l text-center" value="${it.length || ''}" placeholder="${isDirect ? 'Direct' : 'L'}" ${isDirect ? 'disabled style="background: #f1f5f9; color: #94a3b8;"' : ''} oninput="engineerView.recalcVerifyRow(this)">
                  </td>
                  <td>
                    <input type="number" step="any" class="mb-input eng-b text-center" value="${it.breadth || ''}" placeholder="${is1D || isDirect ? (isDirect ? 'Area' : '-') : 'B'}" ${is1D || isDirect ? 'disabled style="background: #f1f5f9; color: #94a3b8;"' : ''} oninput="engineerView.recalcVerifyRow(this)">
                  </td>
                  <td>
                    <input type="number" step="any" class="mb-input eng-d text-center" value="${it.depth_height || ''}" placeholder="${is2D || is1D || isDirect ? (isDirect ? 'Mode' : '-') : 'D'}" ${is2D || is1D || isDirect ? 'disabled style="background: #f1f5f9; color: #94a3b8;"' : ''} oninput="engineerView.recalcVerifyRow(this)">
                  </td>
                  <td>
                    <input type="number" step="any" class="mb-input eng-qty text-center font-bold" style="color: var(--success); font-size: 13px;" value="${it.quantity}" oninput="engineerView.recalcVerifyTotals()">
                  </td>
                </tr>
              `}).join('')}
            </tbody>
          </table>
        </div>

        <!-- Live Physical Quantity Variance Summary Bar (No Currency Disclosed) -->
        <div style="background: #fffdf5; border: 1px solid #fde68a; border-radius: 8px; padding: 14px 18px; margin-top: 12px; display: flex; justify-content: space-between; align-items: center;">
          <div>
            <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: #92400e;">Total Physical Verified Quantity:</div>
            <div style="font-size: 18px; font-weight: 800; font-family: var(--font-mono); color: var(--success);" id="eng-verified-grand-total">
              ${m.total_quantity} ${mainUnit}
            </div>
          </div>
          <div id="eng-variance-indicator-box" style="text-align: right;">
            <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: var(--text-muted);">Quantity Variance vs Contractor Claim:</div>
            <div style="font-size: 16px; font-weight: 800; font-family: var(--font-mono); color: #059669;" id="eng-variance-val">
              0.00 ${mainUnit} (Exact Match)
            </div>
          </div>
        </div>

        <!-- Work Stage Completion % Verification -->
        <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 14px; margin-top: 14px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
            <label class="form-label" style="margin-bottom: 0; color: var(--success); font-weight: 800;">
              <span>🚀</span> Work Stage Physical Execution Progress (% Verification)
            </label>
            <span style="font-size: 18px; font-weight: 800; font-family: var(--font-mono); color: var(--success);" id="modal-eng-stage-pct-val">100%</span>
          </div>
          <div style="display: flex; align-items: center; gap: 12px;">
            <input type="range" min="0" max="100" step="5" value="100" class="form-control" id="modal-eng-stage-pct-slider" style="height: 8px; cursor: pointer; accent-color: var(--success); flex: 1;" oninput="document.getElementById('modal-eng-stage-pct-val').textContent = this.value + '%'; document.getElementById('modal-eng-stage-pct-num').value = this.value;">
            <div style="display: flex; align-items: center; gap: 4px;">
              <input type="number" min="0" max="100" step="any" id="modal-eng-stage-pct-num" value="100" class="form-control text-center font-bold" style="width: 75px; color: var(--success);" oninput="document.getElementById('modal-eng-stage-pct-slider').value = this.value; document.getElementById('modal-eng-stage-pct-val').textContent = this.value + '%';">
              <span style="font-weight: 800; color: var(--success);">%</span>
            </div>
          </div>
          <div style="font-size: 11px; color: var(--text-muted); margin-top: 5px;">
            Verify what percentage of this work package is physically completed and ready for billing approval.
          </div>
        </div>
      </div>

      <!-- Engineer Remarks -->
      <div class="form-group">
        <label class="form-label">Engineer Verification Remarks & Site Observations</label>
        <textarea class="form-control" id="eng-remarks" rows="2" placeholder="e.g. Physical laser measurement conducted. Beam depth and expansion void checked on site.">Physical on-site inspection completed. Measurements verified against structural drawings.</textarea>
      </div>
    `;

    app.openModal('Physical On-Site Verification (MB Verification V2)', bodyHtml, 'Submit Verified Measurement (V2)', async () => {
      const rows = document.querySelectorAll('#eng-verify-tbody tr');
      const items = [];

      rows.forEach(tr => {
        const particular = tr.querySelector('.eng-particular').value;
        const format = tr.querySelector('.eng-format').value;
        const unit = tr.querySelector('.eng-unit').value;
        const nos = parseFloat(tr.querySelector('.eng-nos').value) || 1;
        const l = parseFloat(tr.querySelector('.eng-l').value) || 0;
        const b = parseFloat(tr.querySelector('.eng-b').value) || 0;
        const d = parseFloat(tr.querySelector('.eng-d').value) || 0;
        const qty = parseFloat(tr.querySelector('.eng-qty').value) || 0;

        items.push({
          particular,
          dimension_format: format,
          unit: unit,
          nos,
          length: l,
          breadth: b,
          depth_height: d,
          quantity: qty
        });
      });

      const remarks = document.getElementById('eng-remarks').value;

      const verifyRes = await app.api(`/measurements/${measurementId}/verify`, 'POST', {
        verified_by: app.currentUser.id,
        remarks,
        items
      });

      if (verifyRes.success) {
        app.showToast('Physical verification submitted for Director / Accountant Review & Approval!', 'success');
        app.closeModal();
        app.navigate('pending-reviews');
      } else {
        app.showToast(verifyRes.message || 'Error submitting verification', 'danger');
      }
    }, 'modal-xl');

    // Initial calculation
    engineerView.recalcVerifyTotals();
  },

  setGlobalMode: function(mode) {
    const btnDim = document.getElementById('eng-btn-mode-dim');
    const btnDirect = document.getElementById('eng-btn-mode-direct');
    const rows = document.querySelectorAll('#eng-verify-tbody tr');

    if (mode === 'direct_area') {
      btnDirect.classList.add('active');
      btnDim.classList.remove('active');

      rows.forEach(tr => {
        const select = tr.querySelector('.eng-format');
        select.value = 'Direct_Area';
        engineerView.onFormatChange(select);
      });
    } else {
      btnDim.classList.add('active');
      btnDirect.classList.remove('active');

      rows.forEach(tr => {
        const select = tr.querySelector('.eng-format');
        select.value = '2D';
        engineerView.onFormatChange(select);
      });
    }
  },

  onFormatChange: function(selectEl) {
    const tr = selectEl.closest('tr');
    const format = selectEl.value;
    const nosInput = tr.querySelector('.eng-nos');
    const lInput = tr.querySelector('.eng-l');
    const bInput = tr.querySelector('.eng-b');
    const dInput = tr.querySelector('.eng-d');
    const qtyInput = tr.querySelector('.eng-qty');

    if (format === '3D') {
      nosInput.disabled = false; nosInput.style.background = '#fff';
      lInput.disabled = false; lInput.style.background = '#fff'; lInput.style.color = 'inherit'; lInput.placeholder = 'L';
      bInput.disabled = false; bInput.style.background = '#fff'; bInput.style.color = 'inherit'; bInput.placeholder = 'B';
      dInput.disabled = false; dInput.style.background = '#fff'; dInput.style.color = 'inherit'; dInput.placeholder = 'D';
    } else if (format === '2D') {
      nosInput.disabled = false; nosInput.style.background = '#fff';
      lInput.disabled = false; lInput.style.background = '#fff'; lInput.style.color = 'inherit'; lInput.placeholder = 'L';
      bInput.disabled = false; bInput.style.background = '#fff'; bInput.style.color = 'inherit'; bInput.placeholder = 'B';
      dInput.disabled = true; dInput.style.background = '#f1f5f9'; dInput.style.color = '#94a3b8'; dInput.value = ''; dInput.placeholder = '-';
    } else if (format === '1D') {
      nosInput.disabled = false; nosInput.style.background = '#fff';
      lInput.disabled = false; lInput.style.background = '#fff'; lInput.style.color = 'inherit'; lInput.placeholder = 'L';
      bInput.disabled = true; bInput.style.background = '#f1f5f9'; bInput.style.color = '#94a3b8'; bInput.value = ''; bInput.placeholder = '-';
      dInput.disabled = true; dInput.style.background = '#f1f5f9'; dInput.style.color = '#94a3b8'; dInput.value = ''; dInput.placeholder = '-';
    } else if (format === 'Direct_Area' || format === 'Direct_Qty' || format === 'Count') {
      nosInput.disabled = true; nosInput.style.background = '#f1f5f9'; nosInput.value = '';
      lInput.disabled = true; lInput.style.background = '#f1f5f9'; lInput.style.color = '#94a3b8'; lInput.value = ''; lInput.placeholder = 'Direct';
      bInput.disabled = true; bInput.style.background = '#f1f5f9'; bInput.style.color = '#94a3b8'; bInput.value = ''; bInput.placeholder = 'Area';
      dInput.disabled = true; dInput.style.background = '#f1f5f9'; dInput.style.color = '#94a3b8'; dInput.value = ''; dInput.placeholder = 'Mode';
      qtyInput.focus();
    }

    engineerView.recalcVerifyRow(lInput);
  },

  recalcVerifyRow: function(inputEl) {
    const tr = inputEl.closest('tr');
    const format = tr.querySelector('.eng-format').value;
    const nos = parseFloat(tr.querySelector('.eng-nos').value) || 1;
    const l = parseFloat(tr.querySelector('.eng-l').value) || 0;
    const b = parseFloat(tr.querySelector('.eng-b').value) || 0;
    const d = parseFloat(tr.querySelector('.eng-d').value) || 0;

    let qty = parseFloat(tr.querySelector('.eng-qty').value) || 0;
    if (format === '3D') {
      if (l > 0 && b > 0 && d > 0) qty = nos * l * b * d;
      tr.querySelector('.eng-qty').value = qty.toFixed(2);
    } else if (format === '2D') {
      if (l > 0 && b > 0) qty = nos * l * b;
      tr.querySelector('.eng-qty').value = qty.toFixed(2);
    } else if (format === '1D') {
      if (l > 0) qty = nos * l;
      tr.querySelector('.eng-qty').value = qty.toFixed(2);
    } else if (format === 'Direct_Area' || format === 'Direct_Qty' || format === 'Count') {
      // Direct quantity kept as is
    }

    engineerView.recalcVerifyTotals();
  },

  recalcVerifyTotals: function() {
    const rows = document.querySelectorAll('#eng-verify-tbody tr');
    let totalQty = 0;
    let mainUnit = 'units';

    rows.forEach(tr => {
      const qty = parseFloat(tr.querySelector('.eng-qty').value) || 0;
      const unit = tr.querySelector('.eng-unit').value;
      mainUnit = unit;
      totalQty += qty;
    });

    const grandEl = document.getElementById('eng-verified-grand-total');
    if (grandEl) {
      grandEl.textContent = `${totalQty.toFixed(2)} ${mainUnit}`;
    }

    // Physical quantity variance comparison
    const claimedTotalEl = document.getElementById('eng-contractor-claimed-total');
    const varianceValEl = document.getElementById('eng-variance-val');

    if (claimedTotalEl && varianceValEl) {
      const claimedQty = parseFloat(claimedTotalEl.getAttribute('data-claimed')) || 0;
      const diff = claimedQty - totalQty;

      if (Math.abs(diff) < 0.001) {
        varianceValEl.textContent = `0.00 ${mainUnit} (Exact Match)`;
        varianceValEl.style.color = '#059669';
      } else if (diff > 0) {
        varianceValEl.textContent = `+${diff.toFixed(2)} ${mainUnit} (Contractor Claim Exceeds by ${diff.toFixed(2)})`;
        varianceValEl.style.color = 'var(--danger)';
      } else {
        varianceValEl.textContent = `${diff.toFixed(2)} ${mainUnit} (Verified Greater by ${Math.abs(diff).toFixed(2)})`;
        varianceValEl.style.color = 'var(--brand-blue)';
      }
    }
  }
};
