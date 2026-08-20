/**
 * Admin View Controller
 * Handles Admin Dashboard, Projects, Work Orders, and Users Management
 */

const adminView = {
  // 1. Admin Master Dashboard
  renderDashboard: async function() {
    const contentEl = document.getElementById('app-content');
    const titleEl = document.getElementById('page-title');
    const subtitleEl = document.getElementById('page-subtitle');
    const headerActions = document.getElementById('header-actions');

    titleEl.textContent = 'Admin Command Center';
    subtitleEl.textContent = 'Global overview of construction projects, work orders, contractor measurements, and financial disbursals';

    headerActions.innerHTML = `
      <button class="btn btn-secondary btn-sm" onclick="adminView.showCreateProjectModal()">
        <span>🏢</span> New Project
      </button>
      <button class="btn btn-primary btn-sm" onclick="adminView.showCreateWorkOrderModal()">
        <span>📋</span> New Work Order
      </button>
    `;

    const firmQuery = app.activeFirmId && app.activeFirmId !== 'all' ? `?firmId=${app.activeFirmId}` : '';

    // Fetch master data
    const [prjRes, woRes, billsRes, payRes, auditRes] = await Promise.all([
      app.api(`/projects${firmQuery}`),
      app.api(`/work-orders${firmQuery}`),
      app.api('/running-bills'),
      app.api('/payments'),
      app.api('/audit-logs')
    ]);

    const projects = prjRes.data || [];
    const workOrders = woRes.data || [];
    const bills = billsRes.data || [];
    const payments = payRes.data || [];
    const auditLogs = (auditRes.data || []).slice(0, 5);

    const totalBilled = bills.reduce((s, b) => s + b.basic_amount, 0);
    const totalPaid = payments.reduce((s, p) => s + p.amount, 0);
    const totalOutstanding = totalBilled - totalPaid;

    contentEl.innerHTML = `
      <!-- Top KPI Statistics -->
      <div class="stats-grid">
        <div class="stat-card blue">
          <div class="stat-content">
            <div class="stat-label">Active Projects</div>
            <div class="stat-value">${projects.length}</div>
            <div class="stat-subtitle">Sites & Developments</div>
          </div>
          <div class="stat-icon">🏢</div>
        </div>

        <div class="stat-card amber">
          <div class="stat-content">
            <div class="stat-label">Total Work Orders</div>
            <div class="stat-value">${workOrders.length}</div>
            <div class="stat-subtitle">Across ${projects.length} Sites</div>
          </div>
          <div class="stat-icon">📋</div>
        </div>

        <div class="stat-card green">
          <div class="stat-content">
            <div class="stat-label">Total Paid to Date</div>
            <div class="stat-value">${app.formatCurrency(totalPaid)}</div>
            <div class="stat-subtitle">${payments.length} Vouchers Cleared</div>
          </div>
          <div class="stat-icon">💳</div>
        </div>

        <div class="stat-card red">
          <div class="stat-content">
            <div class="stat-label">Outstanding Payable</div>
            <div class="stat-value">${app.formatCurrency(totalOutstanding)}</div>
            <div class="stat-subtitle">Against Generated RA Bills</div>
          </div>
          <div class="stat-icon">⏳</div>
        </div>
      </div>

      <!-- Projects Health Overview -->
      <div class="card">
        <div class="card-header">
          <div class="card-title">
            <span>🏢</span> Major Construction Projects
          </div>
          <button class="btn btn-secondary btn-sm" onclick="app.navigate('projects')">View All Projects</button>
        </div>
        <div class="card-body" style="padding: 0;">
          <div class="table-container" style="border: none;">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Project Code</th>
                  <th>Project Name</th>
                  <th>Location</th>
                  <th>Work Orders</th>
                  <th class="text-right">Total Billed</th>
                  <th class="text-center">Status</th>
                  <th class="text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${projects.map(p => `
                  <tr>
                    <td class="mono" style="font-weight: 700;">${p.code}</td>
                    <td>
                      <div style="font-weight: 700;">${p.name}</div>
                      <div style="font-size: 11px; color: var(--text-muted);">${p.developer_name}</div>
                    </td>
                    <td>${p.location}</td>
                    <td><span class="badge badge-info">${p.work_orders_count || 0} WOs</span></td>
                    <td class="text-right mono">${app.formatCurrency(p.total_billed)}</td>
                    <td class="text-center">
                      <span class="badge ${p.status === 'Active' || p.status === 'In Progress' ? 'badge-success' : 'badge-neutral'}">${p.status}</span>
                    </td>
                    <td class="text-center">
                      <button class="btn btn-secondary btn-sm" onclick="adminView.showProjectDetailsModal('${p.id}')">View Details</button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Split View: Recent Work Orders & Live Audit Activity -->
      <div style="display: grid; grid-template-columns: 2fr 1fr; gap: 24px;">
        
        <!-- Work Orders Card -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">
              <span>📋</span> Active Work Orders
            </div>
            <button class="btn btn-secondary btn-sm" onclick="app.navigate('work-orders')">View All</button>
          </div>
          <div class="card-body" style="padding: 0;">
            <div class="table-container" style="border: none;">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>WO No</th>
                    <th>Contractor Firm</th>
                    <th>Work Type</th>
                    <th class="text-right">Quotation Total</th>
                    <th class="text-center">Action</th>
                  </tr>
                </thead>
                <tbody>
                  ${workOrders.map(wo => `
                    <tr>
                      <td class="mono font-bold">${wo.wo_number}</td>
                      <td>
                        <div style="font-weight: 700;">${wo.contractor_firm}</div>
                        <div style="font-size: 11px; color: var(--text-muted);">${wo.project_name}</div>
                      </td>
                      <td>${wo.work_type}</td>
                      <td class="text-right mono font-bold">${app.formatCurrency(wo.quotation_total)}</td>
                      <td class="text-center">
                        <button class="btn btn-secondary btn-sm" onclick="printsView.printWorkOrder('${wo.id}')" title="Print Standard Format Work Order">
                          <span>🖨️</span> WO
                        </button>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- Recent Audit Log Feed -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">
              <span>🛡️</span> Live Audit Feed
            </div>
            <button class="btn btn-secondary btn-sm" onclick="app.navigate('audit-trail')">Full Log</button>
          </div>
          <div class="card-body" style="padding: 16px;">
            <div style="display: flex; flex-direction: column; gap: 12px;">
              ${auditLogs.map(log => `
                <div style="padding: 10px; background: #f8fafc; border-radius: 8px; border-left: 3px solid var(--primary); font-size: 12px;">
                  <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 3px;">
                    <span style="font-weight: 700; color: var(--text-primary);">${log.user_name}</span>
                    <span class="badge badge-neutral" style="font-size: 10px;">${log.version}</span>
                  </div>
                  <div style="font-weight: 600; color: var(--primary-dark);">${log.action}</div>
                  <div style="font-size: 11px; color: var(--text-muted); margin-top: 2px;">${app.formatDate(log.timestamp)}</div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>

      </div>
    `;
  },

  // 1.5. Developer Companies & Firms Management
  renderFirms: async function() {
    const contentEl = document.getElementById('app-content');
    const titleEl = document.getElementById('page-title');
    const subtitleEl = document.getElementById('page-subtitle');
    const headerActions = document.getElementById('header-actions');

    titleEl.textContent = 'Developer Companies & Firms';
    subtitleEl.textContent = 'Manage multiple developer entities, company tax credentials (GSTIN/PAN), registered addresses, and corporate banking profiles';

    headerActions.innerHTML = `
      <button class="btn btn-primary" onclick="adminView.showCreateFirmModal()">
        <span>🏢</span> Add New Company / Firm
      </button>
    `;

    const [firmsRes, usersRes, prjRes] = await Promise.all([
      app.api('/firms'),
      app.api('/users'),
      app.api('/projects')
    ]);

    const firms = firmsRes.data || [];
    const allUsers = usersRes.data || [];
    const allProjects = prjRes.data || [];
    const defaultFirm = firms.find(f => f.is_default) || firms[0];

    contentEl.innerHTML = `
      <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-bottom: 20px;">
        <div class="stat-card">
          <div class="stat-icon" style="background: rgba(56, 189, 248, 0.15); color: #38bdf8;">🏢</div>
          <div class="stat-details">
            <div class="stat-label">Registered Companies</div>
            <div class="stat-value">${firms.length}</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon" style="background: rgba(245, 158, 11, 0.15); color: #f59e0b;">⭐</div>
          <div class="stat-details">
            <div class="stat-label">Primary Active Entity</div>
            <div class="stat-value" style="font-size: 15px; font-weight: 800;">${defaultFirm ? defaultFirm.name : 'None'}</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon" style="background: rgba(16, 185, 129, 0.15); color: #10b981;">📑</div>
          <div class="stat-details">
            <div class="stat-label">Tax & Banking Configured</div>
            <div class="stat-value">${firms.filter(f => f.gst_no && f.bank_account_no).length} / ${firms.length}</div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header" style="display: flex; justify-content: space-between; align-items: center;">
          <div class="card-title">Corporate Entity Directory (${firms.length})</div>
          <div style="font-size: 12px; color: var(--text-muted);">
            Multi-tenant company profiles, assigned users, and tax credentials
          </div>
        </div>
        <div class="card-body" style="padding: 0;">
          <div class="table-container" style="border: none;">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Company / Firm Name</th>
                  <th>Legal Entity & Tax IDs</th>
                  <th>Assigned Users & Projects</th>
                  <th>Registered Address & Contact</th>
                  <th>Bank Account Details</th>
                  <th class="text-center">Status</th>
                  <th class="text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${firms.map(f => {
                  const firmUsers = allUsers.filter(u => u.firm_id === f.id || (!u.firm_id && f.is_default));
                  const firmProjects = allProjects.filter(p => p.firm_id === f.id || (!p.firm_id && f.is_default));

                  return `
                    <tr>
                      <td>
                        <div style="font-weight: 800; font-size: 14.5px; color: var(--text-primary); display: flex; align-items: center; gap: 8px;">
                          <span>🏢</span> ${app.escapeHtml(f.name)}
                        </div>
                        <div style="font-size: 11.5px; color: var(--text-muted); margin-top: 2px;">Code: ${f.id}</div>
                      </td>
                      <td>
                        <div style="font-weight: 600;">${app.escapeHtml(f.legal_name || f.name)}</div>
                        <div style="font-size: 11px; color: var(--text-muted); margin-top: 2px;">
                          <strong>GSTIN:</strong> ${app.escapeHtml(f.gst_no || 'N/A')} • <strong>PAN:</strong> ${app.escapeHtml(f.pan_no || 'N/A')}
                        </div>
                      </td>
                      <td>
                        <div style="display: flex; gap: 6px; flex-direction: column;">
                          <button class="btn btn-secondary btn-sm" style="padding: 2px 8px; font-size: 11.5px; justify-content: flex-start;" onclick="adminView.renderUsers({ firmId: '${f.id}' })">
                            <span>👥</span> <strong>${firmUsers.length}</strong> Users / Staff
                          </button>
                          <span style="font-size: 11.5px; color: var(--text-muted); padding-left: 4px;">
                            🏗️ <strong>${firmProjects.length}</strong> Projects
                          </span>
                        </div>
                      </td>
                      <td>
                        <div style="font-size: 12px; color: var(--text-primary);">${app.escapeHtml(f.address || 'N/A')}${f.city ? `, ${f.city}` : ''}${f.state ? `, ${f.state}` : ''}</div>
                        <div style="font-size: 11px; color: var(--text-muted); margin-top: 2px;">
                          📞 ${app.escapeHtml(f.phone || 'N/A')} • ✉️ ${app.escapeHtml(f.email || 'N/A')}
                        </div>
                      </td>
                      <td>
                        <div style="font-weight: 700; font-size: 12px;">${app.escapeHtml(f.bank_name || 'HDFC Bank Ltd')}</div>
                        <div style="font-size: 11px; font-family: var(--font-mono); color: var(--text-muted); margin-top: 2px;">
                          A/C: ${app.escapeHtml(f.bank_account_no || 'N/A')} (IFSC: ${app.escapeHtml(f.bank_ifsc || 'N/A')})
                        </div>
                      </td>
                      <td class="text-center">
                        ${f.is_default ? `
                          <span class="badge" style="background: rgba(16, 185, 129, 0.15); color: #10b981; border: 1px solid rgba(16, 185, 129, 0.3); padding: 4px 10px; font-weight: 700;">
                            ⭐ Primary Default
                          </span>
                        ` : `
                          <span class="badge" style="background: rgba(100, 116, 139, 0.1); color: var(--text-muted); border: 1px solid var(--border-color); padding: 4px 10px;">
                            Secondary Entity
                          </span>
                        `}
                      </td>
                      <td class="text-center">
                        <div style="display: flex; gap: 6px; justify-content: center;">
                          <button class="btn btn-secondary btn-sm" onclick="adminView.showEditFirmModal('${f.id}')" title="Edit Company Details">
                            <span>✏️</span> Edit
                          </button>
                          ${!f.is_default ? `
                            <button class="btn btn-warning btn-sm" onclick="adminView.setDefaultFirm('${f.id}')" title="Make Primary Default Company">
                              <span>⭐</span> Set Default
                            </button>
                            <button class="btn btn-danger btn-sm" onclick="adminView.deleteFirm('${f.id}', '${app.escapeHtml(f.name)}')" title="Delete Company">
                              <span>🗑️</span>
                            </button>
                          ` : ''}
                        </div>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  },

  showCreateFirmModal: function() {
    const bodyHtml = `
      <form id="create-firm-form">
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Company / Firm Name (Display Name) *</label>
            <input type="text" class="form-control" id="firm-name" placeholder="e.g. TwishhBuild Infra Developers" required>
          </div>
          <div class="form-group">
            <label class="form-label">Full Legal Entity Name *</label>
            <input type="text" class="form-control" id="firm-legal-name" placeholder="e.g. TwishhBuild Infra Developers Pvt Ltd" required>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label">GSTIN Identification Number</label>
            <input type="text" class="form-control" id="firm-gst" placeholder="e.g. 27AAAAA1234A1Z5">
          </div>
          <div class="form-group">
            <label class="form-label">PAN Number</label>
            <input type="text" class="form-control" id="firm-pan" placeholder="e.g. AAAAA1234A">
          </div>
        </div>

        <div class="form-row">
          <div class="form-group" style="flex: 2;">
            <label class="form-label">Registered Office Address *</label>
            <input type="text" class="form-control" id="firm-address" placeholder="e.g. Horizon Towers, Expressway Enclave, Baner Road" required>
          </div>
          <div class="form-group">
            <label class="form-label">City *</label>
            <input type="text" class="form-control" id="firm-city" placeholder="e.g. Pune" value="Pune" required>
          </div>
          <div class="form-group">
            <label class="form-label">State *</label>
            <input type="text" class="form-control" id="firm-state" placeholder="e.g. Maharashtra" value="Maharashtra" required>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Official Email</label>
            <input type="email" class="form-control" id="firm-email" placeholder="e.g. contact@twishhbuild.com">
          </div>
          <div class="form-group">
            <label class="form-label">Official Phone / Mobile</label>
            <input type="text" class="form-control" id="firm-phone" placeholder="e.g. +91 98200 11223">
          </div>
        </div>

        <div style="background: var(--bg-card-subtle); border: 1px solid var(--border-color); border-radius: 8px; padding: 14px; margin-top: 12px; margin-bottom: 14px;">
          <div style="font-weight: 700; font-size: 12.5px; text-transform: uppercase; color: var(--text-secondary); margin-bottom: 10px;">
            🏦 Corporate Banking Profile (Used on Cheques & Payment Vouchers)
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Bank Name</label>
              <input type="text" class="form-control" id="firm-bank-name" placeholder="e.g. HDFC Bank Ltd" value="HDFC Bank Ltd">
            </div>
            <div class="form-group">
              <label class="form-label">Current Account Number</label>
              <input type="text" class="form-control mono font-bold" id="firm-bank-account" placeholder="e.g. 502000123456">
            </div>
            <div class="form-group">
              <label class="form-label">IFSC Code</label>
              <input type="text" class="form-control mono" id="firm-bank-ifsc" placeholder="e.g. HDFC0001234">
            </div>
          </div>
        </div>

        <div style="display: flex; align-items: center; gap: 8px;">
          <input type="checkbox" id="firm-is-default" style="width: 16px; height: 16px; cursor: pointer;">
          <label for="firm-is-default" style="font-size: 13px; font-weight: 600; cursor: pointer; margin-bottom: 0;">
            Set as Primary Default Entity (Used for new projects & admin default profile)
          </label>
        </div>
      </form>
    `;

    app.openModal('🏢 Add New Developer Company / Firm', bodyHtml, 'Create Company', async () => {
      const name = document.getElementById('firm-name')?.value.trim();
      const legal_name = document.getElementById('firm-legal-name')?.value.trim();
      const gst_no = document.getElementById('firm-gst')?.value.trim();
      const pan_no = document.getElementById('firm-pan')?.value.trim();
      const address = document.getElementById('firm-address')?.value.trim();
      const city = document.getElementById('firm-city')?.value.trim();
      const state = document.getElementById('firm-state')?.value.trim();
      const email = document.getElementById('firm-email')?.value.trim();
      const phone = document.getElementById('firm-phone')?.value.trim();
      const bank_name = document.getElementById('firm-bank-name')?.value.trim();
      const bank_account_no = document.getElementById('firm-bank-account')?.value.trim();
      const bank_ifsc = document.getElementById('firm-bank-ifsc')?.value.trim();
      const is_default = document.getElementById('firm-is-default')?.checked || false;

      if (!name) {
        app.showToast('Please provide a company/firm name', 'warning');
        return;
      }

      const res = await app.api('/firms', 'POST', {
        name,
        legal_name,
        gst_no,
        pan_no,
        address,
        city,
        state,
        email,
        phone,
        bank_name,
        bank_account_no,
        bank_ifsc,
        is_default
      });

      if (res.success) {
        app.closeModal();
        app.showToast(`Company "${name}" registered successfully!`, 'success');
        adminView.renderFirms();
      } else {
        app.showToast(res.message || 'Failed to create firm', 'danger');
      }
    }, 'modal-lg');
  },

  showEditFirmModal: async function(firmId) {
    const res = await app.api(`/firms/${firmId}`);
    if (!res.success) return;
    const f = res.data;

    const bodyHtml = `
      <form id="edit-firm-form">
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Company / Firm Name (Display Name) *</label>
            <input type="text" class="form-control" id="edit-firm-name" value="${app.escapeHtml(f.name)}" required>
          </div>
          <div class="form-group">
            <label class="form-label">Full Legal Entity Name *</label>
            <input type="text" class="form-control" id="edit-firm-legal-name" value="${app.escapeHtml(f.legal_name || f.name)}" required>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label">GSTIN Identification Number</label>
            <input type="text" class="form-control" id="edit-firm-gst" value="${app.escapeHtml(f.gst_no || '')}">
          </div>
          <div class="form-group">
            <label class="form-label">PAN Number</label>
            <input type="text" class="form-control" id="edit-firm-pan" value="${app.escapeHtml(f.pan_no || '')}">
          </div>
        </div>

        <div class="form-row">
          <div class="form-group" style="flex: 2;">
            <label class="form-label">Registered Office Address *</label>
            <input type="text" class="form-control" id="edit-firm-address" value="${app.escapeHtml(f.address || '')}" required>
          </div>
          <div class="form-group">
            <label class="form-label">City *</label>
            <input type="text" class="form-control" id="edit-firm-city" value="${app.escapeHtml(f.city || 'Pune')}" required>
          </div>
          <div class="form-group">
            <label class="form-label">State *</label>
            <input type="text" class="form-control" id="edit-firm-state" value="${app.escapeHtml(f.state || 'Maharashtra')}" required>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Official Email</label>
            <input type="email" class="form-control" id="edit-firm-email" value="${app.escapeHtml(f.email || '')}">
          </div>
          <div class="form-group">
            <label class="form-label">Official Phone / Mobile</label>
            <input type="text" class="form-control" id="edit-firm-phone" value="${app.escapeHtml(f.phone || '')}">
          </div>
        </div>

        <div style="background: var(--bg-card-subtle); border: 1px solid var(--border-color); border-radius: 8px; padding: 14px; margin-top: 12px; margin-bottom: 14px;">
          <div style="font-weight: 700; font-size: 12.5px; text-transform: uppercase; color: var(--text-secondary); margin-bottom: 10px;">
            🏦 Corporate Banking Profile (Used on Cheques & Payment Vouchers)
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Bank Name</label>
              <input type="text" class="form-control" id="edit-firm-bank-name" value="${app.escapeHtml(f.bank_name || 'HDFC Bank Ltd')}">
            </div>
            <div class="form-group">
              <label class="form-label">Current Account Number</label>
              <input type="text" class="form-control mono font-bold" id="edit-firm-bank-account" value="${app.escapeHtml(f.bank_account_no || '')}">
            </div>
            <div class="form-group">
              <label class="form-label">IFSC Code</label>
              <input type="text" class="form-control mono" id="edit-firm-bank-ifsc" value="${app.escapeHtml(f.bank_ifsc || '')}">
            </div>
          </div>
        </div>

        <div style="display: flex; align-items: center; gap: 8px;">
          <input type="checkbox" id="edit-firm-is-default" ${f.is_default ? 'checked' : ''} style="width: 16px; height: 16px; cursor: pointer;">
          <label for="edit-firm-is-default" style="font-size: 13px; font-weight: 600; cursor: pointer; margin-bottom: 0;">
            Primary Default Entity
          </label>
        </div>
      </form>
    `;

    app.openModal(`Edit Company: ${f.name}`, bodyHtml, 'Save Changes', async () => {
      const name = document.getElementById('edit-firm-name')?.value.trim();
      const legal_name = document.getElementById('edit-firm-legal-name')?.value.trim();
      const gst_no = document.getElementById('edit-firm-gst')?.value.trim();
      const pan_no = document.getElementById('edit-firm-pan')?.value.trim();
      const address = document.getElementById('edit-firm-address')?.value.trim();
      const city = document.getElementById('edit-firm-city')?.value.trim();
      const state = document.getElementById('edit-firm-state')?.value.trim();
      const email = document.getElementById('edit-firm-email')?.value.trim();
      const phone = document.getElementById('edit-firm-phone')?.value.trim();
      const bank_name = document.getElementById('edit-firm-bank-name')?.value.trim();
      const bank_account_no = document.getElementById('edit-firm-bank-account')?.value.trim();
      const bank_ifsc = document.getElementById('edit-firm-bank-ifsc')?.value.trim();
      const is_default = document.getElementById('edit-firm-is-default')?.checked || false;

      if (!name) {
        app.showToast('Please provide a company/firm name', 'warning');
        return;
      }

      const updateRes = await app.api(`/firms/${firmId}`, 'PUT', {
        name,
        legal_name,
        gst_no,
        pan_no,
        address,
        city,
        state,
        email,
        phone,
        bank_name,
        bank_account_no,
        bank_ifsc,
        is_default
      });

      if (updateRes.success) {
        app.closeModal();
        app.showToast(`Company details updated!`, 'success');
        adminView.renderFirms();
      } else {
        app.showToast(updateRes.message || 'Failed to update firm', 'danger');
      }
    }, 'modal-lg');
  },

  setDefaultFirm: async function(firmId) {
    const res = await app.api(`/firms/${firmId}/set-default`, 'POST');
    if (res.success) {
      app.showToast(res.message || 'Set as primary default entity', 'success');
      adminView.renderFirms();
    } else {
      app.showToast(res.message || 'Failed to update default firm', 'danger');
    }
  },

  deleteFirm: async function(firmId, firmName) {
    if (!confirm(`Are you sure you want to remove the firm "${firmName}"?`)) return;
    const res = await app.api(`/firms/${firmId}`, 'DELETE');
    if (res.success) {
      app.showToast(`Firm "${firmName}" deleted`, 'info');
      adminView.renderFirms();
    } else {
      app.showToast(res.message || 'Failed to delete firm', 'danger');
    }
  },

  // 2. Projects Management View
  renderProjects: async function() {
    const contentEl = document.getElementById('app-content');
    const titleEl = document.getElementById('page-title');
    const subtitleEl = document.getElementById('page-subtitle');
    const headerActions = document.getElementById('header-actions');

    titleEl.textContent = 'Projects Master';
    subtitleEl.textContent = 'Manage construction sites, assigned site engineers, and contractor firms';

    headerActions.innerHTML = `
      <button class="btn btn-primary" onclick="adminView.showCreateProjectModal()">
        <span>🏢</span> Create New Project
      </button>
    `;

    const firmQuery = app.activeFirmId && app.activeFirmId !== 'all' ? `?firmId=${app.activeFirmId}` : '';
    const prjRes = await app.api(`/projects${firmQuery}`);
    const projects = prjRes.data || [];

    contentEl.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div class="card-title">All Construction Projects (${projects.length})</div>
        </div>
        <div class="card-body" style="padding: 0;">
          <div class="table-container" style="border: none;">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Project Title & Client</th>
                  <th>Location / Address</th>
                  <th>Active Work Orders</th>
                  <th class="text-right">Total Billed to Date</th>
                  <th class="text-center">Status</th>
                  <th class="text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${projects.map(p => `
                  <tr>
                    <td class="mono font-bold">${p.code}</td>
                    <td>
                      <div style="font-weight: 700; font-size: 14px;">${p.name}</div>
                      <div style="font-size: 11px; color: var(--text-secondary);">${p.developer_name} • ${p.client_name}</div>
                    </td>
                    <td>
                      <div>${p.location}</div>
                      <div style="font-size: 11px; color: var(--text-muted);">${p.address || ''}</div>
                    </td>
                    <td><span class="badge badge-info">${p.work_orders_count || 0} Work Orders</span></td>
                    <td class="text-right mono font-bold" style="color: var(--brand-blue);">${app.formatCurrency(p.total_billed)}</td>
                    <td class="text-center">
                      <span class="badge ${p.status === 'Active' || p.status === 'In Progress' ? 'badge-success' : 'badge-neutral'}">${p.status}</span>
                    </td>
                    <td class="text-center">
                      <button class="btn btn-secondary btn-sm" onclick="adminView.showProjectDetailsModal('${p.id}')">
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

  // 3. Work Orders View (with item breakdown builder)
  renderWorkOrders: async function() {
    const contentEl = document.getElementById('app-content');
    const titleEl = document.getElementById('page-title');
    const subtitleEl = document.getElementById('page-subtitle');
    const headerActions = document.getElementById('header-actions');

    titleEl.textContent = 'Work Orders (Contract Agreements)';
    subtitleEl.textContent = 'Manage itemized rate contracts, flat/point breakdowns, and contractor work allocations';

    headerActions.innerHTML = `
      <button class="btn btn-primary" onclick="adminView.showCreateWorkOrderModal()">
        <span>📋</span> Create Work Order
      </button>
    `;

    const firmQuery = app.activeFirmId && app.activeFirmId !== 'all' ? `?firmId=${app.activeFirmId}` : '';
    const woRes = await app.api(`/work-orders${firmQuery}`);
    const allWorkOrders = woRes.data || [];
    const pendingQuotations = allWorkOrders.filter(w => w.status === 'Pending_Approval' || w.quotation_status === 'Pending_Approval');
    const activeWorkOrders = allWorkOrders.filter(w => w.status !== 'Pending_Approval' && w.quotation_status !== 'Pending_Approval');

    contentEl.innerHTML = `
      <!-- Pending Contractor Quotations Card -->
      ${pendingQuotations.length > 0 ? `
        <div class="card" style="border-left: 4px solid var(--primary); background: #fffdf5; margin-bottom: 20px;">
          <div class="card-header" style="background: transparent;">
            <div class="card-title" style="color: var(--primary-dark);">
              <span>📤</span> Contractor Initial Quotations Awaiting Management Approval (${pendingQuotations.length})
            </div>
          </div>
          <div class="card-body" style="padding: 0;">
            <div class="table-container" style="border: none;">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Quotation Ref</th>
                    <th>Contractor Firm</th>
                    <th>Project</th>
                    <th>Trade / Scope</th>
                    <th class="text-right">Basic Quotation</th>
                    <th class="text-center">Status</th>
                    <th class="text-center">Decision</th>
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
                          <button class="btn btn-success btn-sm" onclick="adminView.showApproveQuotationModal('${q.id}')" title="Review, Edit rates/stages, and Convert to Work Order">
                            <span>✏️</span> Review, Edit & Convert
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

      <!-- Active Work Orders Directory -->
      <div class="card">
        <div class="card-header">
          <div class="card-title">Active Work Orders & Baseline Contracts (${activeWorkOrders.length})</div>
        </div>
        <div class="card-body" style="padding: 0;">
          <div class="table-container" style="border: none;">
            <table class="data-table">
              <thead>
                <tr>
                  <th>WO Number</th>
                  <th>Contractor Firm</th>
                  <th>Project / Site</th>
                  <th>Work Category</th>
                  <th class="text-right">Quotation Total</th>
                  <th class="text-right">Total Billed</th>
                  <th class="text-right">Paid</th>
                  <th class="text-right">Balance Outstanding</th>
                  <th class="text-center">Work Orders & Ledgers</th>
                </tr>
              </thead>
              <tbody>
                ${activeWorkOrders.map(wo => `
                  <tr>
                    <td class="mono font-bold">${wo.wo_number}</td>
                    <td>
                      <div style="font-weight: 700;">${wo.contractor_firm}</div>
                      <div style="font-size: 11px; color: var(--text-muted);">GST: ${wo.contractor_gst || 'N/A'}</div>
                    </td>
                    <td>
                      <div style="font-weight: 600;">${wo.project_name}</div>
                      <div style="font-size: 11px; color: var(--text-muted);">${wo.site_name}</div>
                    </td>
                    <td>
                      <div>${wo.work_type}</div>
                      <div style="font-size: 11px; color: var(--text-muted);">${wo.unit} @ ${app.formatCurrency(wo.rate)}</div>
                    </td>
                    <td class="text-right mono font-bold">${app.formatCurrency(wo.quotation_total)}</td>
                    <td class="text-right mono">${app.formatCurrency(wo.total_billed)}</td>
                    <td class="text-right mono" style="color: var(--success); font-weight: 700;">${app.formatCurrency(wo.total_paid)}</td>
                    <td class="text-right mono font-bold" style="color: var(--danger);">${app.formatCurrency(wo.balance_outstanding)}</td>
                    <td class="text-center">
                      <div style="display: flex; gap: 6px; justify-content: center;">
                        <button class="btn btn-warning btn-sm" onclick="adminView.showEditWorkOrderModal('${wo.id}')" title="Amend / Revise Contract Quantity & Baseline (e.g. 100,000 sqft to 105,000 sqft)">
                          <span>✏️</span> Amend
                        </button>
                        <button class="btn btn-secondary btn-sm" onclick="printsView.printWorkOrder('${wo.id}')" title="Print Work Order Document">
                          <span>🖨️</span> WO
                        </button>
                        <button class="btn btn-primary btn-sm" onclick="printsView.printCumulativeLedger('${wo.id}')" title="Print Cumulative Running Bill Ledger">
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
    `;
  },

  // Modal: Create Project
  showCreateProjectModal: async function() {
    const firmsRes = await app.api('/firms');
    const firms = firmsRes.data || [];

    const bodyHtml = `
      <form id="create-project-form">
        <div class="form-row">
          <div class="form-group" style="flex: 2;">
            <label class="form-label">Owning Developer Company / Firm *</label>
            <select class="form-control" id="new-prj-firm-id" required>
              ${firms.map(f => `
                <option value="${f.id}" ${f.is_default ? 'selected' : ''}>
                  ${app.escapeHtml(f.name)} ${f.is_default ? '(Default Entity)' : ''}
                </option>
              `).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Project Code</label>
            <input type="text" class="form-control" id="new-prj-code" value="PRJ-DEV-${Math.floor(100 + Math.random() * 900)}" required>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Project Name *</label>
            <input type="text" class="form-control" id="new-prj-name" placeholder="e.g. Skyline Towers Wing C" required>
          </div>
          <div class="form-group">
            <label class="form-label">Client Name</label>
            <input type="text" class="form-control" id="new-prj-client" value="Universal Infra Realties">
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Location / City</label>
            <input type="text" class="form-control" id="new-prj-loc" placeholder="e.g. Baner, Pune" value="Pune">
          </div>
          <div class="form-group">
            <label class="form-label">Site Address / Landmark</label>
            <input type="text" class="form-control" id="new-prj-addr" placeholder="e.g. Sector 4, Baner Road">
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Start Date</label>
            <input type="date" class="form-control" id="new-prj-start" value="${new Date().toISOString().split('T')[0]}">
          </div>
          <div class="form-group">
            <label class="form-label">Target Completion Date</label>
            <input type="date" class="form-control" id="new-prj-end">
          </div>
        </div>
      </form>
    `;

    app.openModal('Create New Construction Project', bodyHtml, 'Create Project', async () => {
      const firmId = document.getElementById('new-prj-firm-id')?.value;
      const code = document.getElementById('new-prj-code')?.value;
      const name = document.getElementById('new-prj-name')?.value;
      const client = document.getElementById('new-prj-client')?.value;
      const loc = document.getElementById('new-prj-loc')?.value;
      const addr = document.getElementById('new-prj-addr')?.value;
      const start = document.getElementById('new-prj-start')?.value;
      const end = document.getElementById('new-prj-end')?.value;

      if (!name) {
        app.showToast('Please enter the project name', 'danger');
        return;
      }

      const res = await app.api('/projects', 'POST', {
        firm_id: firmId,
        code,
        name,
        client_name: client,
        location: loc,
        address: addr,
        start_date: start,
        end_date: end,
        operator_id: app.currentUser?.id || 'ADMIN',
        operator_name: app.currentUser?.name || 'Administrator'
      });

      if (res.success) {
        app.showToast(`Project "${name}" created successfully!`, 'success');
        app.closeModal();
        adminView.renderProjects();
      } else {
        app.showToast(res.message || 'Error creating project', 'danger');
      }
    });
  },

  // Modal: Project Details & Assigned Engineers/Contractors
  showProjectDetailsModal: async function(projectId) {
    const res = await app.api(`/projects/${projectId}`);
    if (!res.success) return;
    const p = res.data;

    const bodyHtml = `
      <div style="margin-bottom: 20px;">
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <div>
            <h2 style="font-size: 18px; font-weight: 800;">${p.name}</h2>
            <div style="color: var(--text-muted); font-size: 12px;">${p.developer_name} • ${p.code}</div>
          </div>
          <span class="badge badge-success">${p.status}</span>
        </div>
      </div>

      <div class="stats-grid" style="grid-template-columns: 1fr 1fr 1fr; margin-bottom: 20px;">
        <div class="stat-card blue" style="padding: 12px;">
          <div class="stat-label">Active Work Orders</div>
          <div class="stat-value" style="font-size: 16px;">${(p.work_orders || []).length} Packages</div>
        </div>
        <div class="stat-card amber" style="padding: 12px;">
          <div class="stat-label">Total Billed to Date</div>
          <div class="stat-value" style="font-size: 16px;">${app.formatCurrency(p.total_billed || 0)}</div>
        </div>
        <div class="stat-card green" style="padding: 12px;">
          <div class="stat-label">Total Paid to Date</div>
          <div class="stat-value" style="font-size: 16px;">${app.formatCurrency(p.total_paid || 0)}</div>
        </div>
      </div>

      <div style="margin-bottom: 16px;">
        <div class="form-label">Assigned Site Engineers</div>
        <div style="display: flex; gap: 10px; flex-wrap: wrap;">
          ${(p.engineers || []).map(e => `
            <div style="background: #f8fafc; border: 1px solid var(--border-color); padding: 8px 12px; border-radius: 8px; display: flex; align-items: center; gap: 8px;">
              <span>👷‍♂️</span> <strong>${e.name}</strong> (${e.email})
            </div>
          `).join('') || '<div style="color: var(--text-muted);">No engineers assigned</div>'}
        </div>
      </div>

      <div style="margin-bottom: 16px;">
        <div class="form-label">Assigned Contractors</div>
        <div style="display: flex; gap: 10px; flex-wrap: wrap;">
          ${(p.contractors || []).map(c => `
            <div style="background: #f8fafc; border: 1px solid var(--border-color); padding: 8px 12px; border-radius: 8px; display: flex; align-items: center; gap: 8px;">
              <span>🏗️</span> <strong>${c.firm_name || c.name}</strong>
            </div>
          `).join('') || '<div style="color: var(--text-muted);">No contractors assigned</div>'}
        </div>
      </div>

      <div>
        <div class="form-label">Associated Work Orders (${(p.work_orders || []).length})</div>
        <table class="data-table" style="font-size: 12px;">
          <thead>
            <tr>
              <th>WO No</th>
              <th>Contractor Firm</th>
              <th>Work Type</th>
              <th class="text-right">Total Amount</th>
            </tr>
          </thead>
          <tbody>
            ${(p.work_orders || []).map(w => `
              <tr>
                <td class="mono font-bold">${w.wo_number}</td>
                <td>${w.contractor_firm}</td>
                <td>${w.work_type}</td>
                <td class="text-right mono font-bold">${app.formatCurrency(w.grand_total)}</td>
              </tr>
            `).join('') || '<tr><td colspan="4" class="text-center">No work orders created</td></tr>'}
          </tbody>
        </table>
      </div>
    `;

    app.openModal(`Project Overview: ${p.name}`, bodyHtml, null, null, 'modal-lg');
  },

  // Modal: Create Work Order (with item breakdown builder)
  showCreateWorkOrderModal: async function() {
    const [prjRes, usersRes] = await Promise.all([
      app.api('/projects'),
      app.api('/users')
    ]);

    const projects = prjRes.data || [];
    const contractors = (usersRes.data || []).filter(u => u.role_code === 'contractor');
    const engineers = (usersRes.data || []).filter(u => u.role_code === 'engineer');

    const bodyHtml = `
      <form id="create-wo-form">
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Select Project</label>
            <select class="form-control" id="wo-project-id" required>
              ${projects.map(p => `<option value="${p.id}">${p.name} (${p.code})</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Assign Contractor Firm</label>
            <select class="form-control" id="wo-contractor-id" required>
              ${contractors.map(c => `<option value="${c.id}">${c.firm_name || c.name}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Assign Lead Site Engineer</label>
            <select class="form-control" id="wo-engineer-id">
              ${engineers.map(e => `<option value="${e.id}">${e.name} (${e.email})</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Site / Wing Name</label>
            <input type="text" class="form-control" id="wo-site-name" placeholder="e.g. HORIZON TOWERS - WING A" required>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Work Type / Scope</label>
            <input type="text" class="form-control" id="wo-work-type" placeholder="e.g. Waterproofing & Protective Membrane System" required>
          </div>
          <div class="form-group">
            <label class="form-label">Default Work Measurement Unit</label>
            <select class="form-control" id="wo-unit-select">
              <option value="Point/flat" selected>Point/flat</option>
              <option value="cum">cum (Cubic Meter)</option>
              <option value="sqm">sqm (Square Meter)</option>
              <option value="sqft">sqft (Square Feet)</option>
              <option value="rmt">rmt (Running Meter)</option>
              <option value="rft">rft (Running Feet)</option>
              <option value="Nos">Nos (Units)</option>
              <option value="cuft">cuft (Cubic Feet)</option>
              <option value="Brass">Brass (100 cuft)</option>
              <option value="MT">MT (Metric Tonne)</option>
              <option value="Kg">Kg</option>
            </select>
          </div>
        </div>

        <!-- Itemized Breakdown Grid -->
        <div style="margin-top: 16px; margin-bottom: 16px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
            <label class="form-label" style="margin-bottom: 0;">Itemized Scope Breakdown (Standard Structure)</label>
            <button type="button" class="btn btn-secondary btn-sm" onclick="adminView.addWOItemRow()">+ Add Item Row</button>
          </div>

          <table class="mb-grid-table" id="wo-items-builder-table">
            <thead>
              <tr>
                <th style="width: 45px;">Sr</th>
                <th>Particular / Flat Type</th>
                <th style="width: 100px;">Point / Qty</th>
                <th style="width: 110px;">Rate (₹)</th>
                <th style="width: 130px; text-align: right;">Total (₹)</th>
                <th style="width: 40px;"></th>
              </tr>
            </thead>
            <tbody id="wo-items-tbody">
              <tr>
                <td class="text-center font-bold">1</td>
                <td><input type="text" class="mb-input" value="WING A Header" placeholder="Particular Header" onchange="adminView.recalcWOTotals()"></td>
                <td><input type="number" class="mb-input" value="233" oninput="adminView.recalcWOTotals()"></td>
                <td><input type="number" class="mb-input" value="0" oninput="adminView.recalcWOTotals()"></td>
                <td class="text-right mono font-bold item-total-val">₹0</td>
                <td></td>
              </tr>
              <tr>
                <td class="text-center font-bold">2</td>
                <td><input type="text" class="mb-input" value="2BHK Waterproofing" placeholder="Particular" onchange="adminView.recalcWOTotals()"></td>
                <td><input type="number" class="mb-input" value="98" oninput="adminView.recalcWOTotals()"></td>
                <td><input type="number" class="mb-input" value="9000" oninput="adminView.recalcWOTotals()"></td>
                <td class="text-right mono font-bold item-total-val">₹8,82,000</td>
                <td><button type="button" class="btn btn-danger btn-sm" onclick="this.closest('tr').remove(); adminView.recalcWOTotals();">✕</button></td>
              </tr>
              <tr>
                <td class="text-center font-bold">3</td>
                <td><input type="text" class="mb-input" value="3BHK Waterproofing" placeholder="Particular" onchange="adminView.recalcWOTotals()"></td>
                <td><input type="number" class="mb-input" value="84" oninput="adminView.recalcWOTotals()"></td>
                <td><input type="number" class="mb-input" value="10500" oninput="adminView.recalcWOTotals()"></td>
                <td class="text-right mono font-bold item-total-val">₹8,82,000</td>
                <td><button type="button" class="btn btn-danger btn-sm" onclick="this.closest('tr').remove(); adminView.recalcWOTotals();">✕</button></td>
              </tr>
            </tbody>
          </table>

          <div style="background: #f8fafc; border: 1px solid var(--border-color); border-radius: 8px; padding: 12px; margin-top: 10px; display: flex; justify-content: space-between; align-items: center;">
            <div style="font-weight: 700; color: var(--text-secondary);">Quotation Total (Excl. GST):</div>
            <div style="font-size: 18px; font-weight: 800; font-family: var(--font-mono); color: var(--primary-dark);" id="wo-builder-grand-total">₹17,64,000</div>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Start Date</label>
            <input type="date" class="form-control" id="wo-start-date" value="${new Date().toISOString().split('T')[0]}">
          </div>
          <div class="form-group">
            <label class="form-label">End Date</label>
            <input type="date" class="form-control" id="wo-end-date">
          </div>
        </div>
      </form>
    `;

    app.openModal('Create Work Order', bodyHtml, 'Issue Work Order', async () => {
      const projectId = document.getElementById('wo-project-id').value;
      const contractorId = document.getElementById('wo-contractor-id').value;
      const engineerId = document.getElementById('wo-engineer-id').value;
      const siteName = document.getElementById('wo-site-name').value;
      const workType = document.getElementById('wo-work-type').value;
      const unit = document.getElementById('wo-unit-select').value;
      const startDate = document.getElementById('wo-start-date').value;
      const endDate = document.getElementById('wo-end-date').value;

      // Extract items from table
      const rows = document.querySelectorAll('#wo-items-tbody tr');
      const items = [];
      rows.forEach((tr, idx) => {
        const inputs = tr.querySelectorAll('input');
        const particular = inputs[0].value;
        const qty = parseFloat(inputs[1].value) || 0;
        const rate = parseFloat(inputs[2].value) || 0;
        const isHeader = rate === 0;

        items.push({
          sr_no: idx + 1,
          particular,
          unit_type: unit,
          quantity: qty,
          rate,
          total_amount: isHeader ? 0 : qty * rate,
          is_header: isHeader
        });
      });

      const res = await app.api('/work-orders', 'POST', {
        project_id: projectId,
        contractor_id: contractorId,
        engineer_id: engineerId,
        site_name: siteName,
        work_type: workType,
        unit: unit,
        start_date: startDate,
        end_date: endDate,
        items,
        operator_id: app.currentUser.id,
        operator_name: app.currentUser.name
      });

      if (res.success) {
        app.showToast(`Work Order ${res.data.wo_number} issued successfully!`, 'success');
        app.closeModal();
        adminView.renderWorkOrders();
      } else {
        app.showToast(res.message || 'Error issuing work order', 'danger');
      }
    }, 'modal-lg');
  },

  addWOItemRow: function() {
    const tbody = document.getElementById('wo-items-tbody');
    const rowCount = tbody.querySelectorAll('tr').length + 1;
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="text-center font-bold">${rowCount}</td>
      <td><input type="text" class="mb-input" placeholder="e.g. 4BHK Luxury Waterproofing" onchange="adminView.recalcWOTotals()"></td>
      <td><input type="number" class="mb-input" value="1" oninput="adminView.recalcWOTotals()"></td>
      <td><input type="number" class="mb-input" value="10000" oninput="adminView.recalcWOTotals()"></td>
      <td class="text-right mono font-bold item-total-val">₹10,000</td>
      <td><button type="button" class="btn btn-danger btn-sm" onclick="this.closest('tr').remove(); adminView.recalcWOTotals();">✕</button></td>
    `;
    tbody.appendChild(tr);
    this.recalcWOTotals();
  },

  recalcWOTotals: function() {
    let grand = 0;
    const rows = document.querySelectorAll('#wo-items-tbody tr');
    rows.forEach(tr => {
      const inputs = tr.querySelectorAll('input');
      if (inputs.length >= 3) {
        const qty = parseFloat(inputs[1].value) || 0;
        const rate = parseFloat(inputs[2].value) || 0;
        const total = qty * rate;
        grand += total;
        const valCell = tr.querySelector('.item-total-val');
        if (valCell) valCell.textContent = app.formatCurrency(total);
      }
    });
    const grandEl = document.getElementById('wo-builder-grand-total');
    if (grandEl) grandEl.textContent = app.formatCurrency(grand);
  },

  // 4. Users & Roles Management View
  renderUsers: async function(filterRole = null) {
    const contentEl = document.getElementById('app-content');
    const titleEl = document.getElementById('page-title');
    const subtitleEl = document.getElementById('page-subtitle');
    const headerActions = document.getElementById('header-actions');

    titleEl.textContent = 'Users & Roles Management Hub';
    subtitleEl.textContent = 'Control, add, edit, and remove Site Engineers, Directors/Accountants, and Contractors';

    headerActions.innerHTML = `
      <button class="btn btn-primary btn-sm" onclick="adminView.showCreateUserModal()">
        <span>➕</span> Add New User
      </button>
    `;

    const [usersRes, rolesRes] = await Promise.all([
      app.api('/users'),
      app.api('/roles')
    ]);

    const allUsers = usersRes.data || [];
    const roles = rolesRes.data || [];

    const displayedUsers = filterRole ? allUsers.filter(u => u.role_code === filterRole) : allUsers;

    const engineersCount = allUsers.filter(u => u.role_code === 'engineer').length;
    const directorsCount = allUsers.filter(u => u.role_code === 'director_accountant').length;
    const contractorsCount = allUsers.filter(u => u.role_code === 'contractor').length;
    const adminsCount = allUsers.filter(u => u.role_code === 'admin').length;

    contentEl.innerHTML = `
      <!-- User Stats KPI Grid -->
      <div class="stats-grid">
        <div class="stat-card blue" style="cursor: pointer;" onclick="adminView.renderUsers('engineer')">
          <div class="stat-content">
            <div class="stat-label">Site Engineers</div>
            <div class="stat-value">${engineersCount}</div>
            <div class="stat-subtitle">Field Measurement & Quality</div>
          </div>
          <div class="stat-icon">👷‍♂️</div>
        </div>

        <div class="stat-card green" style="cursor: pointer;" onclick="adminView.renderUsers('director_accountant')">
          <div class="stat-content">
            <div class="stat-label">Directors & Accountants</div>
            <div class="stat-value" style="color: var(--success);">${directorsCount}</div>
            <div class="stat-subtitle">Approvals, Billing & Payments</div>
          </div>
          <div class="stat-icon">💼</div>
        </div>

        <div class="stat-card amber" style="cursor: pointer;" onclick="adminView.renderUsers('contractor')">
          <div class="stat-content">
            <div class="stat-label">Contractors & Vendors</div>
            <div class="stat-value" style="color: var(--primary-dark);">${contractorsCount}</div>
            <div class="stat-subtitle">Work Execution & Bill Claims</div>
          </div>
          <div class="stat-icon">🏗️</div>
        </div>

        <div class="stat-card blue" style="cursor: pointer;" onclick="adminView.renderUsers('admin')">
          <div class="stat-content">
            <div class="stat-label">Administrators</div>
            <div class="stat-value">${adminsCount}</div>
            <div class="stat-subtitle">Master System Controllers</div>
          </div>
          <div class="stat-icon">👨‍💼</div>
        </div>
      </div>

      <!-- Filter Tabs & Actions -->
      <div class="card" style="padding: 12px 18px; margin-bottom: 18px;">
        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
          <div style="display: flex; gap: 8px; flex-wrap: wrap;">
            <button class="btn btn-sm ${!filterRole ? 'btn-primary' : 'btn-secondary'}" onclick="adminView.renderUsers(null)">
              All Users (${allUsers.length})
            </button>
            <button class="btn btn-sm ${filterRole === 'engineer' ? 'btn-primary' : 'btn-secondary'}" onclick="adminView.renderUsers('engineer')">
              <span>👷‍♂️</span> Engineers (${engineersCount})
            </button>
            <button class="btn btn-sm ${filterRole === 'director_accountant' ? 'btn-primary' : 'btn-secondary'}" onclick="adminView.renderUsers('director_accountant')">
              <span>💼</span> Directors / Accountants (${directorsCount})
            </button>
            <button class="btn btn-sm ${filterRole === 'contractor' ? 'btn-primary' : 'btn-secondary'}" onclick="adminView.renderUsers('contractor')">
              <span>🏗️</span> Contractors (${contractorsCount})
            </button>
            <button class="btn btn-sm ${filterRole === 'admin' ? 'btn-primary' : 'btn-secondary'}" onclick="adminView.renderUsers('admin')">
              <span>👨‍💼</span> Admins (${adminsCount})
            </button>
          </div>

          <button class="btn btn-success btn-sm" onclick="adminView.showCreateUserModal('${filterRole || 'engineer'}')">
            <span>➕</span> Add User
          </button>
        </div>
      </div>

      <!-- Users Directory Table -->
      <div class="card">
        <div class="card-header">
          <div class="card-title">
            <span>👥</span> Users Directory ${filterRole ? `(${filterRole.toUpperCase()})` : `(${displayedUsers.length})`}
          </div>
        </div>
        <div class="card-body" style="padding: 0;">
          <div class="table-container" style="border: none;">
            <table class="data-table">
              <thead>
                <tr>
                  <th style="width: 50px;" class="text-center">Avatar</th>
                  <th>Full Name</th>
                  <th>Role</th>
                  <th>Email Address</th>
                  <th>Phone</th>
                  <th>Firm / Department</th>
                  <th>GST Number</th>
                  <th class="text-center" style="width: 140px;">Management Actions</th>
                </tr>
              </thead>
              <tbody>
                ${displayedUsers.length > 0 ? displayedUsers.map(u => {
                  const roleBadgeClass = u.role_code === 'admin' ? 'badge-primary' : u.role_code === 'engineer' ? 'badge-info' : u.role_code === 'director_accountant' ? 'badge-success' : 'badge-warning';
                  const roleLabel = u.role_code === 'admin' ? 'Administrator' : u.role_code === 'engineer' ? 'Site Engineer' : u.role_code === 'director_accountant' ? 'Director / Accountant' : 'Contractor';

                  return `
                    <tr>
                      <td class="text-center" style="font-size: 24px;">${u.avatar || '👤'}</td>
                      <td>
                        <div style="font-weight: 700; color: var(--text-primary); font-size: 13.5px;">${u.name}</div>
                        <div class="mono" style="font-size: 11px; color: var(--text-muted);">${u.id}</div>
                      </td>
                      <td>
                        <span class="badge ${roleBadgeClass}">${roleLabel}</span>
                      </td>
                      <td>
                        <a href="mailto:${u.email}" style="color: var(--primary-dark); font-weight: 600; text-decoration: none;">${u.email}</a>
                      </td>
                      <td>${u.phone || '—'}</td>
                      <td>
                        <div style="font-weight: 600;">${u.firm_name || '—'}</div>
                      </td>
                      <td class="mono font-bold" style="font-size: 11.5px;">${u.gst_no || '—'}</td>
                      <td class="text-center">
                        <div style="display: flex; gap: 6px; justify-content: center;">
                          <button class="btn btn-secondary btn-sm" onclick="adminView.showEditUserModal('${u.id}')" title="Edit User">
                            <span>✏️</span> Edit
                          </button>
                          ${u.id !== 'USR-001' && u.email !== 'admin@twishhbuild.com' && u.email !== 'admin@constromgmt.com' ? `
                            <button class="btn btn-danger btn-sm" onclick="adminView.deleteUser('${u.id}', '${u.name}')" title="Remove User from System">
                              <span>🗑️</span> Remove
                            </button>
                          ` : `
                            <span class="badge badge-neutral" title="Primary System Admin" style="font-size: 10px;">Primary Admin</span>
                          `}
                        </div>
                      </td>
                    </tr>
                  `;
                }).join('') : `
                  <tr>
                    <td colspan="8" class="text-center" style="padding: 30px; color: var(--text-muted);">
                      No users found for this category.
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

  // Modal: Add New User (Engineer, Director/Accountant, Contractor)
  showCreateUserModal: function(defaultRole = 'engineer') {
    const bodyHtml = `
      <form id="create-user-form">
        <div style="background: #f8fafc; border: 1px solid var(--border-color); border-radius: 8px; padding: 12px 16px; margin-bottom: 16px;">
          <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: var(--text-muted);">Add New Team Member / Vendor</div>
          <div style="font-size: 12.5px; color: var(--text-secondary); margin-top: 2px;">
            Create user credentials for Site Engineers, Directors/Accountants, or Contractors.
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Select User Role *</label>
            <select class="form-control font-bold" id="new-user-role" onchange="adminView.onRoleSelectChange(this.value)" required>
              <option value="engineer" ${defaultRole === 'engineer' ? 'selected' : ''}>👷‍♂️ Site Engineer (Field Inspection & Quality)</option>
              <option value="director_accountant" ${defaultRole === 'director_accountant' ? 'selected' : ''}>💼 Director / Accountant (Approvals, RA Bills & Payments)</option>
              <option value="contractor" ${defaultRole === 'contractor' ? 'selected' : ''}>🏗️ Contractor (Vendor / Quotations & Bill Claims)</option>
              <option value="admin" ${defaultRole === 'admin' ? 'selected' : ''}>👨‍💼 System Administrator</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Full Name *</label>
            <input type="text" class="form-control" id="new-user-name" placeholder="e.g. Er. Sunil Rao / Patel Waterproofing" required>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Email Address (Login ID) *</label>
            <input type="email" class="form-control" id="new-user-email" placeholder="e.g. sunil.engineer@twishhbuild.com" required>
          </div>
          <div class="form-group">
            <label class="form-label">Phone / Mobile Number</label>
            <input type="text" class="form-control" id="new-user-phone" placeholder="+91 98000 00000">
          </div>
        </div>

        <div class="form-row" id="firm-gst-row">
          <div class="form-group">
            <label class="form-label" id="firm-label">Firm / Department Name</label>
            <input type="text" class="form-control" id="new-user-firm" placeholder="e.g. Balaji Enterprises / Quality Control Dept">
          </div>
          <div class="form-group" id="gst-group">
            <label class="form-label">GSTIN (For Contractors)</label>
            <input type="text" class="form-control mono" id="new-user-gst" placeholder="27XXXXX0000X1ZX">
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Account Password</label>
          <input type="password" class="form-control" id="new-user-password" value="password123" placeholder="Default: password123">
        </div>
      </form>
    `;

    app.openModal('Add New User / Team Member', bodyHtml, 'Create User Account', async () => {
      const name = document.getElementById('new-user-name').value.trim();
      const email = document.getElementById('new-user-email').value.trim();
      const role = document.getElementById('new-user-role').value;
      const phone = document.getElementById('new-user-phone').value.trim();
      const firm = document.getElementById('new-user-firm').value.trim();
      const gst = document.getElementById('new-user-gst').value.trim();
      const password = document.getElementById('new-user-password').value || 'password123';

      if (!name || !email) {
        app.showToast('Name and email are required', 'danger');
        return;
      }

      const res = await app.api('/users', 'POST', {
        name,
        email,
        role_code: role,
        phone,
        firm_name: firm,
        gst_no: gst,
        password,
        operator_id: app.currentUser.id,
        operator_name: app.currentUser.name
      });

      if (res.success) {
        app.showToast(`User ${name} (${role}) added successfully!`, 'success');
        app.closeModal();
        adminView.renderUsers();
      } else {
        app.showToast(res.message || 'Error creating user', 'danger');
      }
    }, 'modal-md');
  },

  onRoleSelectChange: function(role) {
    const gstGroup = document.getElementById('gst-group');
    const firmLabel = document.getElementById('firm-label');
    if (role === 'contractor') {
      if (gstGroup) gstGroup.style.display = 'block';
      if (firmLabel) firmLabel.textContent = 'Contractor Business / Firm Name *';
    } else {
      if (firmLabel) firmLabel.textContent = 'Department / Division';
    }
  },

  // Modal: Edit User Details
  showEditUserModal: async function(userId) {
    const res = await app.api('/users');
    const user = (res.data || []).find(u => u.id === userId);
    if (!user) return;

    const bodyHtml = `
      <form id="edit-user-form">
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Full Name *</label>
            <input type="text" class="form-control" id="edit-user-name" value="${user.name}" required>
          </div>
          <div class="form-group">
            <label class="form-label">Email Address *</label>
            <input type="email" class="form-control" id="edit-user-email" value="${user.email}" required>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Role</label>
            <select class="form-control font-bold" id="edit-user-role" required>
              <option value="engineer" ${user.role_code === 'engineer' ? 'selected' : ''}>👷‍♂️ Site Engineer</option>
              <option value="director_accountant" ${user.role_code === 'director_accountant' ? 'selected' : ''}>💼 Director / Accountant</option>
              <option value="contractor" ${user.role_code === 'contractor' ? 'selected' : ''}>🏗️ Contractor</option>
              <option value="admin" ${user.role_code === 'admin' ? 'selected' : ''}>👨‍💼 Administrator</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Phone Number</label>
            <input type="text" class="form-control" id="edit-user-phone" value="${user.phone || ''}">
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Firm / Department Name</label>
            <input type="text" class="form-control" id="edit-user-firm" value="${user.firm_name || ''}">
          </div>
          <div class="form-group">
            <label class="form-label">GSTIN (For Contractors)</label>
            <input type="text" class="form-control mono" id="edit-user-gst" value="${user.gst_no || ''}">
          </div>
        </div>
      </form>
    `;

    app.openModal(`Edit User: ${user.name}`, bodyHtml, 'Save Changes', async () => {
      const name = document.getElementById('edit-user-name').value.trim();
      const email = document.getElementById('edit-user-email').value.trim();
      const role = document.getElementById('edit-user-role').value;
      const phone = document.getElementById('edit-user-phone').value.trim();
      const firm = document.getElementById('edit-user-firm').value.trim();
      const gst = document.getElementById('edit-user-gst').value.trim();

      const updateRes = await app.api(`/users/${userId}`, 'PUT', {
        name,
        email,
        role_code: role,
        phone,
        firm_name: firm,
        gst_no: gst,
        operator_id: app.currentUser ? app.currentUser.id : 'ADMIN',
        operator_name: app.currentUser ? app.currentUser.name : 'Administrator'
      });

      if (updateRes.success) {
        // If the updated user is the currently logged in user, update app.currentUser, localStorage, and UI immediately!
        if (app.currentUser && (app.currentUser.id === userId || app.currentUser.email === user.email)) {
          app.currentUser.name = name;
          app.currentUser.email = email;
          app.currentUser.role_code = role;
          app.currentUser.phone = phone;
          app.currentUser.firm_name = firm;
          app.currentUser.gst_no = gst;
          app.currentUser.role_name = role === 'engineer' ? 'Site Engineer' : role === 'director_accountant' ? 'Director / Accountant' : role === 'contractor' ? 'Contractor' : 'Administrator';
          app.currentUser.avatar = role === 'engineer' ? '👷‍♂️' : role === 'director_accountant' ? '💼' : role === 'contractor' ? '🏗️' : '👨‍💼';
          localStorage.setItem('twishhbuild_auth_user', JSON.stringify(app.currentUser));
          app.updateUserSessionUI();
        }

        app.showToast(`User "${name}" updated successfully!`, 'success');
        app.closeModal();
        await adminView.renderUsers();
      } else {
        app.showToast(updateRes.message || 'Error updating user', 'danger');
      }
    }, 'modal-md');
  },

  // Delete User
  deleteUser: async function(userId, userName) {
    if (!confirm(`Are you sure you want to remove user "${userName}" from the system?`)) {
      return;
    }

    const res = await app.api(`/users/${userId}`, 'DELETE');
    if (res.success) {
      app.showToast(res.message, 'success');
      adminView.renderUsers();
    } else {
      app.showToast(res.message || 'Error removing user', 'danger');
    }
  },

  showEditWorkOrderModal: function(workOrderId) {
    return adminView.showApproveQuotationModal(workOrderId);
  },

  // Modal: Review, Edit & Convert Contractor Quotation into Work Order OR Amend Active Contract
  showApproveQuotationModal: async function(workOrderId) {
    const [woRes, stagesRes, engRes] = await Promise.all([
      app.api(`/work-orders/${workOrderId}`),
      app.api(`/work-stages?workOrderId=${workOrderId}`),
      app.api('/users?role_code=engineer')
    ]);

    const q = woRes.data;
    if (!q) return;
    const stages = stagesRes.data || [];
    const engineers = engRes.data || [];
    const isActive = q.status === 'Active' || q.status === 'Completed';

    const defaultStages = stages.length > 0 ? stages : [
      { stage_name: 'Stage 1: Surface Preparation & Base Cleaning', weightage_pct: 25 },
      { stage_name: 'Stage 2: Core Waterproofing / Structural Execution', weightage_pct: 35 },
      { stage_name: 'Stage 3: 72-Hour Flood Ponding & Quality Testing', weightage_pct: 20 },
      { stage_name: 'Stage 4: Protective Screed Layer & Handover', weightage_pct: 20 }
    ];

    const bodyHtml = `
      <div style="background: ${isActive ? '#ecfdf5' : '#fffbeb'}; border: 1px solid ${isActive ? '#a7f3d0' : '#fde68a'}; border-radius: 8px; padding: 12px 14px; margin-bottom: 16px;">
        <div style="display: flex; justify-content: space-between; align-items: flex-start;">
          <div>
            <div style="font-size: 11px; font-weight: 800; text-transform: uppercase; color: ${isActive ? '#065f46' : '#b45309'};">
              ${isActive ? 'Work Order Amendment & Revised Baseline' : 'Contractor Initial Quotation Review'}
            </div>
            <div style="font-size: 16px; font-weight: 800; color: #1e293b; margin-top: 2px;">
              ${q.firm_name}
            </div>
            <div style="font-size: 12px; color: #475569; margin-top: 2px;">
              <strong>Project:</strong> ${q.project ? q.project.name : 'Main Site'} | <strong>Contract Ref:</strong> ${q.wo_number}
            </div>
          </div>
          <div style="text-align: right;">
            <span class="badge ${isActive ? 'badge-success' : 'badge-warning'}" style="font-size: 12px; padding: 6px 10px;">
              ${isActive ? 'Active Contract' : 'Pending Approval & Conversion'}
            </span>
          </div>
        </div>
      </div>

      <form id="approve-quotation-form">
        <div style="font-weight: 800; font-size: 13px; color: var(--text-primary); margin-bottom: 8px; border-bottom: 1px solid var(--border-color); padding-bottom: 4px;">
          1. Trade Scope & Commercial Terms (e.g. adjust 100,000 to 105,000 sqft)
        </div>

        <div class="form-row">
          <div class="form-group" style="flex: 2;">
            <label class="form-label">Trade / Work Category *</label>
            <input type="text" class="form-control font-bold" id="appr-work-type" value="${q.work_type || ''}" required>
          </div>
          <div class="form-group" style="flex: 2;">
            <label class="form-label">Site / Wing Location</label>
            <input type="text" class="form-control" id="appr-site-name" value="${q.site_name || ''}">
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Measurement Unit</label>
            <select class="form-control" id="appr-unit" onchange="adminView.onApprUnitChange(this.value)">
              <option value="sqft" ${q.unit === 'sqft' ? 'selected' : ''}>sqft (Square Feet)</option>
              <option value="sqm" ${q.unit === 'sqm' ? 'selected' : ''}>sqm (Square Meters)</option>
              <option value="Point/flat" ${q.unit === 'Point/flat' ? 'selected' : ''}>Point/flat (Flats / Toilets)</option>
              <option value="cum" ${q.unit === 'cum' ? 'selected' : ''}>cum (Cubic Meters)</option>
              <option value="rmt" ${q.unit === 'rmt' ? 'selected' : ''}>rmt (Running Meters)</option>
              <option value="nos" ${q.unit === 'nos' ? 'selected' : ''}>nos (Numbers / Units)</option>
              <option value="custom">✏️ Custom Unit...</option>
            </select>
            <input type="text" class="form-control" id="appr-custom-unit" placeholder="Enter custom unit..." style="display: none; margin-top: 6px;">
          </div>
          <div class="form-group">
            <label class="form-label">Agreed Rate (₹)</label>
            <input type="number" step="0.01" class="form-control mono font-bold" id="appr-rate" value="${q.rate || 0}" oninput="adminView.recalcApprAmounts()">
          </div>
          <div class="form-group">
            <label class="form-label">Estimated / Revised Quantity</label>
            <input type="number" step="0.01" class="form-control mono font-bold" id="appr-qty" value="${q.estimated_qty || 0}" oninput="adminView.recalcApprAmounts()">
          </div>
        </div>

        <div class="form-row" style="background: #f8fafc; border: 1px solid var(--border-color); border-radius: 8px; padding: 10px; margin-bottom: 14px;">
          <div class="form-group" style="margin-bottom: 0;">
            <label class="form-label">Contract Baseline Quotation (₹) *</label>
            <input type="number" step="1" class="form-control mono font-bold" id="appr-amount" value="${q.quotation_total || 0}" style="font-size: 15px; color: var(--brand-blue);" oninput="adminView.recalcApprAmounts(true)" required>
          </div>
          <div class="form-group" style="margin-bottom: 0;">
            <label class="form-label">GST Rate (%)</label>
            <input type="number" step="1" class="form-control mono" id="appr-gst" value="${q.gst_pct !== undefined ? q.gst_pct : 18}" oninput="adminView.recalcApprAmounts()">
          </div>
          <div class="form-group" style="margin-bottom: 0; display: flex; flex-direction: column; justify-content: flex-end;">
            <div style="font-size: 11px; color: var(--text-muted);">Grand Total (incl. GST):</div>
            <div id="appr-grand-total-preview" style="font-size: 16px; font-weight: 900; font-family: var(--font-mono); color: var(--success); margin-top: 2px;">
              ${app.formatCurrency(q.grand_total || q.quotation_total)}
            </div>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Assign Supervising Site Engineer *</label>
          <select class="form-control font-bold" id="appr-engineer-id" required>
            ${engineers.length > 0 ? engineers.map(e => `
              <option value="${e.id}" ${q.engineer_id === e.id ? 'selected' : ''}>${e.name} (${e.firm_name || e.email})</option>
            `).join('') : '<option value="">No engineers registered yet (Create in Users & Roles)</option>'}
          </select>
          <div style="font-size: 11px; color: var(--text-muted); margin-top: 4px;">
            This site engineer will physically inspect execution and verify % completion on site (rates are strictly concealed from engineer).
          </div>
        </div>

        <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 16px; margin-bottom: 8px; border-bottom: 1px solid var(--border-color); padding-bottom: 4px;">
          <div style="font-weight: 800; font-size: 13px; color: var(--text-primary);">
            2. Work Execution Milestone Stages (% Weightage)
          </div>
          <div style="display: flex; gap: 8px; align-items: center;">
            <span id="appr-stage-total-badge" class="badge badge-success" style="font-size: 11.5px; padding: 4px 8px;">Total: 100%</span>
            <button type="button" class="btn btn-secondary btn-sm" onclick="adminView.addApprStageRow()" style="font-size: 11px; padding: 3px 8px;">
              <span>➕</span> Add Stage Row
            </button>
          </div>
        </div>

        <div id="appr-stages-container" style="display: flex; flex-direction: column; gap: 8px; margin-bottom: 14px;">
          ${defaultStages.map((st, idx) => `
            <div class="appr-stage-row" style="display: flex; gap: 8px; align-items: center; background: #fff; border: 1px solid var(--border-color); border-radius: 6px; padding: 6px 10px;">
              <span class="appr-stage-idx font-bold mono" style="font-size: 12px; color: var(--text-muted); width: 22px;">#${idx + 1}</span>
              <input type="text" class="form-control form-control-sm appr-stage-name" value="${st.stage_name || ''}" placeholder="Stage description..." style="flex: 1;" required>
              <div style="display: flex; align-items: center; gap: 4px; width: 110px;">
                <input type="number" step="1" min="1" max="100" class="form-control form-control-sm mono text-right appr-stage-pct" value="${st.weightage_pct || 25}" oninput="adminView.recalcApprStages()" required>
                <span style="font-size: 12px; font-weight: 700;">%</span>
              </div>
              <button type="button" class="btn btn-danger btn-sm" onclick="adminView.removeApprStageRow(this)" title="Remove stage" style="padding: 2px 6px; font-size: 12px;">
                🗑️
              </button>
            </div>
          `).join('')}
        </div>

        <div class="form-group">
          <label class="form-label">Scope Description / Variation Justification</label>
          <textarea class="form-control" id="appr-description" rows="2" placeholder="Technical specifications or variation notes...">${q.description || ''}</textarea>
        </div>

        <div class="form-group">
          <label class="form-label">Management Approval Remarks & Terms</label>
          <textarea class="form-control" id="appr-remarks" rows="2" placeholder="e.g. Revised contract baseline as per site measurements.">${isActive ? 'Contract baseline amended as per approved site variation.' : 'Quotation approved. Work Order issued to contractor. Baseline ledger initialized.'}</textarea>
        </div>
      </form>
    `;

    const mainBtnText = isActive ? '💾 Update Contract Baseline' : '🚀 Convert to Active Work Order';

    app.openModal(isActive ? `Amend Contract Baseline: ${q.wo_number}` : `Review & Convert Quotation: ${q.wo_number}`, bodyHtml, mainBtnText, async () => {
      await adminView.submitQuotationApproval(workOrderId, !isActive);
    }, 'modal-lg');

    // Attach secondary save button to modal footer if quotation
    if (!isActive) {
      setTimeout(() => {
        const modalFooter = document.querySelector('.modal-footer');
        if (modalFooter && !document.getElementById('btn-save-quot-edits')) {
          const saveBtn = document.createElement('button');
          saveBtn.id = 'btn-save-quot-edits';
          saveBtn.type = 'button';
          saveBtn.className = 'btn btn-secondary';
          saveBtn.innerHTML = '<span>💾</span> Save Edits (Keep Quotation)';
          saveBtn.onclick = async () => {
            await adminView.submitQuotationApproval(workOrderId, false);
          };
          modalFooter.insertBefore(saveBtn, modalFooter.firstChild);
        }
        adminView.recalcApprStages();
      }, 100);
    } else {
      setTimeout(() => {
        adminView.recalcApprStages();
      }, 100);
    }
  },

  onApprUnitChange: function(unitVal) {
    const customInput = document.getElementById('appr-custom-unit');
    if (customInput) {
      customInput.style.display = unitVal === 'custom' ? 'block' : 'none';
      if (unitVal === 'custom') customInput.focus();
    }
  },

  recalcApprAmounts: function(fromAmountDirect = false) {
    const rateEl = document.getElementById('appr-rate');
    const qtyEl = document.getElementById('appr-qty');
    const amountEl = document.getElementById('appr-amount');
    const gstEl = document.getElementById('appr-gst');
    const previewEl = document.getElementById('appr-grand-total-preview');

    let basic = 0;
    if (fromAmountDirect) {
      basic = parseFloat(amountEl.value) || 0;
    } else {
      const r = parseFloat(rateEl.value) || 0;
      const q = parseFloat(qtyEl.value) || 0;
      basic = r * q;
      if (basic > 0 && amountEl) amountEl.value = Math.round(basic);
      else if (amountEl) basic = parseFloat(amountEl.value) || 0;
    }

    const gst = parseFloat(gstEl ? gstEl.value : 18) || 0;
    const grand = basic + (basic * gst / 100);

    if (previewEl) {
      previewEl.textContent = app.formatCurrency(grand);
    }
  },

  addApprStageRow: function() {
    const container = document.getElementById('appr-stages-container');
    if (!container) return;

    const rowCount = container.querySelectorAll('.appr-stage-row').length + 1;
    const rowDiv = document.createElement('div');
    rowDiv.className = 'appr-stage-row';
    rowDiv.style = 'display: flex; gap: 8px; align-items: center; background: #fff; border: 1px solid var(--border-color); border-radius: 6px; padding: 6px 10px;';
    rowDiv.innerHTML = `
      <span class="appr-stage-idx font-bold mono" style="font-size: 12px; color: var(--text-muted); width: 22px;">#${rowCount}</span>
      <input type="text" class="form-control form-control-sm appr-stage-name" placeholder="Stage description..." style="flex: 1;" required>
      <div style="display: flex; align-items: center; gap: 4px; width: 110px;">
        <input type="number" step="1" min="1" max="100" class="form-control form-control-sm mono text-right appr-stage-pct" value="20" oninput="adminView.recalcApprStages()" required>
        <span style="font-size: 12px; font-weight: 700;">%</span>
      </div>
      <button type="button" class="btn btn-danger btn-sm" onclick="adminView.removeApprStageRow(this)" title="Remove stage" style="padding: 2px 6px; font-size: 12px;">
        🗑️
      </button>
    `;
    container.appendChild(rowDiv);
    adminView.reindexApprStages();
    adminView.recalcApprStages();
  },

  removeApprStageRow: function(btn) {
    const container = document.getElementById('appr-stages-container');
    const rows = container.querySelectorAll('.appr-stage-row');
    if (rows.length <= 1) {
      app.showToast('At least 1 execution stage is required.', 'warning');
      return;
    }
    const row = btn.closest('.appr-stage-row');
    if (row) row.remove();
    adminView.reindexApprStages();
    adminView.recalcApprStages();
  },

  reindexApprStages: function() {
    const container = document.getElementById('appr-stages-container');
    if (!container) return;
    const rows = container.querySelectorAll('.appr-stage-row');
    rows.forEach((r, idx) => {
      const idxEl = r.querySelector('.appr-stage-idx');
      if (idxEl) idxEl.textContent = `#${idx + 1}`;
    });
  },

  recalcApprStages: function() {
    const container = document.getElementById('appr-stages-container');
    const badge = document.getElementById('appr-stage-total-badge');
    if (!container || !badge) return;

    const pcts = container.querySelectorAll('.appr-stage-pct');
    let total = 0;
    pcts.forEach(p => total += (parseFloat(p.value) || 0));

    badge.textContent = `Total: ${total}%`;
    if (total === 100) {
      badge.className = 'badge badge-success';
    } else {
      badge.className = 'badge badge-warning';
    }
  },

  submitQuotationApproval: async function(workOrderId, convertToWorkOrder = true) {
    const workType = document.getElementById('appr-work-type').value.trim();
    const siteName = document.getElementById('appr-site-name').value.trim();
    const unitSelect = document.getElementById('appr-unit').value;
    const customUnit = document.getElementById('appr-custom-unit') ? document.getElementById('appr-custom-unit').value.trim() : '';
    const unit = unitSelect === 'custom' ? (customUnit || 'units') : unitSelect;
    const rate = parseFloat(document.getElementById('appr-rate').value) || 0;
    const qty = parseFloat(document.getElementById('appr-qty').value) || 0;
    const amount = parseFloat(document.getElementById('appr-amount').value) || (rate * qty);
    const gstPct = parseFloat(document.getElementById('appr-gst').value) || 0;
    const engineerId = document.getElementById('appr-engineer-id').value;
    const description = document.getElementById('appr-description').value.trim();
    const remarks = document.getElementById('appr-remarks').value.trim();

    if (!workType) {
      app.showToast('Please enter trade / work category', 'warning');
      return;
    }
    if (amount <= 0) {
      app.showToast('Please specify a valid quotation amount', 'warning');
      return;
    }

    // Collect stages
    const stageRows = document.querySelectorAll('#appr-stages-container .appr-stage-row');
    const stages = [];
    let stageTotalPct = 0;
    stageRows.forEach((r, idx) => {
      const nameInput = r.querySelector('.appr-stage-name');
      const pctInput = r.querySelector('.appr-stage-pct');
      const sName = nameInput ? nameInput.value.trim() : `Stage ${idx + 1}`;
      const sPct = pctInput ? (parseFloat(pctInput.value) || 0) : 0;
      if (sName) {
        stages.push({ stage_name: sName, weightage_pct: sPct });
        stageTotalPct += sPct;
      }
    });

    if (convertToWorkOrder && stageTotalPct !== 100) {
      if (!confirm(`Warning: Execution stages total is ${stageTotalPct}% (recommended: 100%). Do you still want to proceed?`)) {
        return;
      }
    }

    const payload = {
      approved_by: app.currentUser.id,
      engineer_id: engineerId,
      work_type: workType,
      site_name: siteName,
      unit: unit,
      rate: rate,
      estimated_qty: qty,
      quotation_amount: amount,
      gst_pct: gstPct,
      description: description,
      stages: stages,
      remarks: remarks
    };

    let res;
    if (convertToWorkOrder) {
      res = await app.api(`/work-orders/${workOrderId}/convert-to-work-order`, 'POST', payload);
    } else {
      res = await app.api(`/work-orders/${workOrderId}`, 'PUT', payload);
    }

    if (res.success) {
      app.showToast(res.message, 'success');
      app.closeModal();
      adminView.renderWorkOrders();
    } else {
      app.showToast(res.message || 'Error processing quotation', 'danger');
    }
  },

  // Modal: Reject Contractor Quotation
  showRejectQuotationModal: async function(workOrderId) {
    const remarks = prompt('Enter management rejection reason / feedback for contractor:');
    if (remarks === null) return;

    const res = await app.api(`/work-orders/${workOrderId}/reject-quotation`, 'POST', {
      rejected_by: app.currentUser.id,
      remarks: remarks || 'Rates not matching project budget'
    });

    if (res.success) {
      app.showToast('Quotation rejected', 'info');
      adminView.renderWorkOrders();
    } else {
      app.showToast(res.message || 'Error rejecting quotation', 'danger');
    }
  },

  // 5. Unified Company Profile & Team Management Hub (Merged Workspace)
  renderCompanyTeam: async function(params = {}) {
    const contentEl = document.getElementById('app-content');
    const titleEl = document.getElementById('page-title');
    const subtitleEl = document.getElementById('page-subtitle');
    const headerActions = document.getElementById('header-actions');

    const activeTab = params.tab || 'users'; // 'users' or 'profile'

    titleEl.textContent = 'Company Profile & Team Workspace';
    subtitleEl.textContent = 'Manage corporate developer credentials, registered office & bank details, and site team users & contractor partners';

    if (activeTab === 'users') {
      headerActions.innerHTML = `
        <button class="btn btn-primary" onclick="adminView.showCreateUserModal()">
          <span>➕</span> Add Team Member / Contractor
        </button>
      `;
    } else {
      headerActions.innerHTML = `
        <button class="btn btn-primary" onclick="adminView.showCreateFirmModal()">
          <span>🏢</span> Add Affiliated Entity
        </button>
      `;
    }

    const [usersRes, firmsRes, prjRes] = await Promise.all([
      app.api('/users'),
      app.api('/firms'),
      app.api('/projects')
    ]);

    let users = usersRes.data || [];
    const firms = firmsRes.data || [];
    const allProjects = prjRes.data || [];
    const defaultFirm = firms.find(f => f.is_default) || firms[0] || {
      id: 'FIRM-001',
      name: app.currentUser?.firm_name || 'My Company',
      legal_name: app.currentUser?.firm_name || 'My Company Legal Entity',
      gst_no: app.currentUser?.gst_no || 'Unregistered',
      pan_no: 'N/A',
      address: 'Corporate Headquarters',
      city: 'Pune',
      state: 'Maharashtra',
      pincode: '411001',
      email: app.currentUser?.email || 'admin@company.com',
      phone: app.currentUser?.phone || '8805132884',
      bank_name: 'HDFC Bank Ltd',
      bank_account_no: '502000123456',
      bank_ifsc: 'HDFC0001234'
    };

    const activeFilterRole = params.role || 'all';
    const activeFilterFirm = params.firmId || (app.activeFirmId !== 'all' ? app.activeFirmId : 'all');

    if (activeFilterRole !== 'all') {
      users = users.filter(u => u.role_code === activeFilterRole);
    }
    if (activeFilterFirm !== 'all') {
      users = users.filter(u => u.firm_id === activeFilterFirm || (!u.firm_id && firms.find(f => f.is_default)?.id === activeFilterFirm));
    }

    const allUsersCount = (usersRes.data || []).length;
    const adminCount = (usersRes.data || []).filter(u => u.role_code === 'admin').length;
    const engCount = (usersRes.data || []).filter(u => u.role_code === 'engineer').length;
    const dirCount = (usersRes.data || []).filter(u => u.role_code === 'director_accountant').length;
    const contCount = (usersRes.data || []).filter(u => u.role_code === 'contractor').length;

    contentEl.innerHTML = `
      <!-- SUB-NAVIGATION TABS -->
      <div style="display: flex; gap: 8px; margin-bottom: 20px; border-bottom: 1px solid var(--border-color); padding-bottom: 12px;">
        <button class="btn ${activeTab === 'users' ? 'btn-primary' : 'btn-secondary'}" onclick="adminView.renderCompanyTeam({ tab: 'users' })" style="font-weight: 700;">
          <span>👥</span> Team Users & Contractors (${allUsersCount})
        </button>
        <button class="btn ${activeTab === 'profile' ? 'btn-primary' : 'btn-secondary'}" onclick="adminView.renderCompanyTeam({ tab: 'profile' })" style="font-weight: 700;">
          <span>🏢</span> Company Profile & Bank Details
        </button>
      </div>

      ${activeTab === 'users' ? `
        <!-- TAB 1: USERS & CONTRACTORS -->
        <!-- Stats Grid -->
        <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 20px;">
          <div class="stat-card">
            <div class="stat-icon" style="background: rgba(56, 189, 248, 0.15); color: #38bdf8;">👥</div>
            <div class="stat-details">
              <div class="stat-label">Total Team Members</div>
              <div class="stat-value">${allUsersCount}</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon" style="background: rgba(245, 158, 11, 0.15); color: #f59e0b;">👑</div>
            <div class="stat-details">
              <div class="stat-label">Company Admins</div>
              <div class="stat-value">${adminCount}</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon" style="background: rgba(16, 185, 129, 0.15); color: #10b981;">👷‍♂️</div>
            <div class="stat-details">
              <div class="stat-label">Engineers & Finance</div>
              <div class="stat-value">${engCount + dirCount}</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon" style="background: rgba(168, 85, 247, 0.15); color: #a855f7;">🏗️</div>
            <div class="stat-details">
              <div class="stat-label">Contractor Partners</div>
              <div class="stat-value">${contCount}</div>
            </div>
          </div>
        </div>

        <!-- Role Filter Strip -->
        <div class="card" style="margin-bottom: 18px; padding: 12px 18px;">
          <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px;">
            <div style="display: flex; gap: 6px; flex-wrap: wrap;">
              <button class="btn btn-sm ${activeFilterRole === 'all' ? 'btn-primary' : 'btn-secondary'}" onclick="adminView.renderCompanyTeam({ tab: 'users', role: 'all', firmId: '${activeFilterFirm}' })">
                All Roles (${allUsersCount})
              </button>
              <button class="btn btn-sm ${activeFilterRole === 'admin' ? 'btn-primary' : 'btn-secondary'}" onclick="adminView.renderCompanyTeam({ tab: 'users', role: 'admin', firmId: '${activeFilterFirm}' })">
                👑 Admins (${adminCount})
              </button>
              <button class="btn btn-sm ${activeFilterRole === 'engineer' ? 'btn-primary' : 'btn-secondary'}" onclick="adminView.renderCompanyTeam({ tab: 'users', role: 'engineer', firmId: '${activeFilterFirm}' })">
                👷‍♂️ Engineers (${engCount})
              </button>
              <button class="btn btn-sm ${activeFilterRole === 'director_accountant' ? 'btn-primary' : 'btn-secondary'}" onclick="adminView.renderCompanyTeam({ tab: 'users', role: 'director_accountant', firmId: '${activeFilterFirm}' })">
                💼 Finance (${dirCount})
              </button>
              <button class="btn btn-sm ${activeFilterRole === 'contractor' ? 'btn-primary' : 'btn-secondary'}" onclick="adminView.renderCompanyTeam({ tab: 'users', role: 'contractor', firmId: '${activeFilterFirm}' })">
                🏗️ Contractors (${contCount})
              </button>
            </div>
            ${firms.length > 1 ? `
              <div style="display: flex; align-items: center; gap: 8px;">
                <label style="font-size: 12px; font-weight: 700; color: var(--text-secondary); margin-bottom: 0;">🏢 Entity:</label>
                <select class="form-control" style="width: auto; padding: 4px 10px; font-size: 12.5px; font-weight: 600;" onchange="adminView.renderCompanyTeam({ tab: 'users', role: '${activeFilterRole}', firmId: this.value })">
                  <option value="all" ${activeFilterFirm === 'all' ? 'selected' : ''}>🌐 All Entities</option>
                  ${firms.map(f => `<option value="${f.id}" ${activeFilterFirm === f.id ? 'selected' : ''}>${app.escapeHtml(f.name)}</option>`).join('')}
                </select>
              </div>
            ` : ''}
          </div>
        </div>

        <!-- Users Directory Table -->
        <div class="card">
          <div class="card-header" style="display: flex; justify-content: space-between; align-items: center;">
            <div class="card-title">Team Users & Contractors Directory (${users.length})</div>
          </div>
          <div class="card-body" style="padding: 0;">
            <div class="table-responsive">
              <table class="table" style="width: 100%;">
                <thead>
                  <tr>
                    <th style="padding: 12px 16px;">USER PROFILE</th>
                    <th style="padding: 12px 16px;">SYSTEM ROLE</th>
                    <th style="padding: 12px 16px;">COMPANY / FIRM</th>
                    <th style="padding: 12px 16px;">CONTACT PHONE</th>
                    <th style="padding: 12px 16px; text-align: center;">ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  ${users.map(u => {
                    const roleBadgeClass = u.role_code === 'admin' ? 'badge-danger' 
                      : u.role_code === 'director_accountant' ? 'badge-warning' 
                      : u.role_code === 'engineer' ? 'badge-info' 
                      : 'badge-success';
                    
                    const roleDisplayName = u.role_code === 'admin' ? 'Company Admin'
                      : u.role_code === 'director_accountant' ? 'Director / Accountant'
                      : u.role_code === 'engineer' ? 'Site Engineer'
                      : 'Contractor Vendor';

                    return `
                      <tr>
                        <td style="padding: 12px 16px;">
                          <div style="display: flex; align-items: center; gap: 10px;">
                            <div style="width: 36px; height: 36px; border-radius: 8px; background: rgba(255,255,255,0.06); display: flex; align-items: center; justify-content: center; font-size: 20px; flex-shrink: 0;">
                              ${u.avatar || '👤'}
                            </div>
                            <div>
                              <div style="font-weight: 700; font-size: 13.5px; color: var(--text-primary);">${app.escapeHtml(u.name)}</div>
                              <div style="font-size: 11.5px; color: var(--text-muted); font-family: var(--font-mono);">${app.escapeHtml(u.email)}</div>
                            </div>
                          </div>
                        </td>
                        <td style="padding: 12px 16px;">
                          <span class="badge ${roleBadgeClass}" style="padding: 4px 10px; font-weight: 700; font-size: 11px;">
                            ${roleDisplayName}
                          </span>
                        </td>
                        <td style="padding: 12px 16px;">
                          <div style="font-weight: 600; font-size: 13px;">${app.escapeHtml(u.firm_name || defaultFirm.name)}</div>
                          ${u.gst_no ? `<div style="font-size: 11px; color: var(--text-muted); font-family: var(--font-mono);">GSTIN: ${app.escapeHtml(u.gst_no)}</div>` : ''}
                        </td>
                        <td style="padding: 12px 16px;">
                          <div style="font-size: 13px; font-weight: 600; font-family: var(--font-mono);">${app.escapeHtml(u.phone || '—')}</div>
                        </td>
                        <td style="padding: 12px 16px; text-align: center;">
                          <div style="display: flex; gap: 6px; justify-content: center;">
                            <button class="btn btn-secondary btn-sm" onclick="adminView.showEditUserModal('${u.id}')" title="Edit User">
                              <span>✏️</span> Edit
                            </button>
                            <button class="btn btn-secondary btn-sm" onclick="adminView.showChangeUserPasswordModal('${u.id}', '${app.escapeHtml(u.name)}')" title="Reset Password">
                              <span>🔑</span>
                            </button>
                            ${u.id !== 'USR-001' ? `
                              <button class="btn btn-danger btn-sm" onclick="adminView.deleteUser('${u.id}', '${app.escapeHtml(u.name)}')" title="Remove User">
                                <span>🗑️</span>
                              </button>
                            ` : ''}
                          </div>
                        </td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ` : `
        <!-- TAB 2: COMPANY PROFILE & BANKING -->
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 24px;">
          <!-- Left: Legal Company Profile Card -->
          <div class="card">
            <div class="card-header" style="display: flex; justify-content: space-between; align-items: center;">
              <h3 class="card-title">🏢 Primary Corporate Entity</h3>
              <button class="btn btn-outline btn-sm" onclick="adminView.showEditFirmModal('${defaultFirm.id}')">
                <span>✏️</span> Edit Company Info
              </button>
            </div>
            <div class="card-body">
              <div style="display: flex; flex-direction: column; gap: 14px;">
                <div>
                  <div style="font-size: 11px; text-transform: uppercase; font-weight: 700; color: var(--text-muted);">Trade / Operating Name</div>
                  <div style="font-size: 18px; font-weight: 800; color: var(--text-primary); margin-top: 2px;">${app.escapeHtml(defaultFirm.name)}</div>
                </div>

                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
                  <div>
                    <div style="font-size: 11px; text-transform: uppercase; font-weight: 700; color: var(--text-muted);">Legal Entity Name</div>
                    <div style="font-weight: 600; font-size: 13.5px; color: var(--text-primary); margin-top: 2px;">${app.escapeHtml(defaultFirm.legal_name || defaultFirm.name)}</div>
                  </div>
                  <div>
                    <div style="font-size: 11px; text-transform: uppercase; font-weight: 700; color: var(--text-muted);">GSTIN Number</div>
                    <div style="font-weight: 700; font-size: 13.5px; font-family: var(--font-mono); color: #f59e0b; margin-top: 2px;">${app.escapeHtml(defaultFirm.gst_no || 'Unregistered')}</div>
                  </div>
                </div>

                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
                  <div>
                    <div style="font-size: 11px; text-transform: uppercase; font-weight: 700; color: var(--text-muted);">Company PAN</div>
                    <div style="font-weight: 600; font-size: 13px; font-family: var(--font-mono); margin-top: 2px;">${app.escapeHtml(defaultFirm.pan_no || 'N/A')}</div>
                  </div>
                  <div>
                    <div style="font-size: 11px; text-transform: uppercase; font-weight: 700; color: var(--text-muted);">Primary Phone / Mobile</div>
                    <div style="font-weight: 600; font-size: 13px; font-family: var(--font-mono); margin-top: 2px;">${app.escapeHtml(defaultFirm.phone || '8805132884')}</div>
                  </div>
                </div>

                <div>
                  <div style="font-size: 11px; text-transform: uppercase; font-weight: 700; color: var(--text-muted);">Registered Office Address</div>
                  <div style="font-size: 13px; color: var(--text-primary); margin-top: 2px;">
                    ${app.escapeHtml(defaultFirm.address || 'Corporate Headquarters')}, ${app.escapeHtml(defaultFirm.city || 'Pune')} ${app.escapeHtml(defaultFirm.state || 'Maharashtra')} ${app.escapeHtml(defaultFirm.pincode || '411001')}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Right: Banking & Payment Disbursal Profile -->
          <div class="card">
            <div class="card-header" style="display: flex; justify-content: space-between; align-items: center;">
              <h3 class="card-title">💳 Corporate Banking & Disbursal Details</h3>
              <button class="btn btn-outline btn-sm" onclick="adminView.showEditFirmModal('${defaultFirm.id}')">
                <span>✏️</span> Edit Bank Details
              </button>
            </div>
            <div class="card-body">
              <div style="display: flex; flex-direction: column; gap: 14px;">
                <div style="padding: 12px; background: rgba(56,189,248,0.08); border: 1px solid rgba(56,189,248,0.2); border-radius: 8px;">
                  <div style="font-size: 11.5px; font-weight: 700; color: #38bdf8;">Used on Official Vouchers & Invoices</div>
                  <div style="font-size: 12px; color: var(--text-secondary); margin-top: 2px;">
                    These banking credentials will automatically print on contractor payment vouchers, RA bill receipts, and retention releases.
                  </div>
                </div>

                <div>
                  <div style="font-size: 11px; text-transform: uppercase; font-weight: 700; color: var(--text-muted);">Bank Name</div>
                  <div style="font-weight: 800; font-size: 15px; color: var(--text-primary); margin-top: 2px;">${app.escapeHtml(defaultFirm.bank_name || 'HDFC Bank Ltd')}</div>
                </div>

                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
                  <div>
                    <div style="font-size: 11px; text-transform: uppercase; font-weight: 700; color: var(--text-muted);">Current Account Number</div>
                    <div style="font-weight: 800; font-size: 14px; font-family: var(--font-mono); color: #10b981; margin-top: 2px;">${app.escapeHtml(defaultFirm.bank_account_no || '502000123456')}</div>
                  </div>
                  <div>
                    <div style="font-size: 11px; text-transform: uppercase; font-weight: 700; color: var(--text-muted);">IFSC Routing Code</div>
                    <div style="font-weight: 800; font-size: 14px; font-family: var(--font-mono); color: #f59e0b; margin-top: 2px;">${app.escapeHtml(defaultFirm.bank_ifsc || 'HDFC0001234')}</div>
                  </div>
                </div>

                <div>
                  <div style="font-size: 11px; text-transform: uppercase; font-weight: 700; color: var(--text-muted);">Official Billing Email</div>
                  <div style="font-weight: 600; font-size: 13px; font-family: var(--font-mono); margin-top: 2px;">${app.escapeHtml(defaultFirm.email || app.currentUser?.email || 'billing@company.com')}</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        ${firms.length > 1 ? `
          <!-- Affiliated Entities Table (if multiple) -->
          <div class="card">
            <div class="card-header">
              <h3 class="card-title">All Affiliated Legal Entities (${firms.length})</h3>
            </div>
            <div class="card-body" style="padding: 0;">
              <div class="table-responsive">
                <table class="table" style="width: 100%;">
                  <thead>
                    <tr>
                      <th style="padding: 12px 16px;">Entity Name</th>
                      <th style="padding: 12px 16px;">Tax IDs</th>
                      <th style="padding: 12px 16px;">Bank Account</th>
                      <th style="padding: 12px 16px; text-align: center;">Default</th>
                      <th style="padding: 12px 16px; text-align: center;">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${firms.map(f => `
                      <tr>
                        <td style="padding: 12px 16px;">
                          <div style="font-weight: 700;">${app.escapeHtml(f.name)}</div>
                          <div style="font-size: 11.5px; color: var(--text-muted);">${app.escapeHtml(f.city || '')}</div>
                        </td>
                        <td style="padding: 12px 16px;">
                          <div style="font-size: 12px; font-family: var(--font-mono);">GST: ${app.escapeHtml(f.gst_no || 'N/A')}</div>
                        </td>
                        <td style="padding: 12px 16px;">
                          <div style="font-size: 12px; font-family: var(--font-mono);">${app.escapeHtml(f.bank_name || '')} • ${app.escapeHtml(f.bank_account_no || '')}</div>
                        </td>
                        <td style="padding: 12px 16px; text-align: center;">
                          ${f.is_default ? '<span class="badge badge-success">⭐ Default Primary</span>' : `
                            <button class="btn btn-outline btn-sm" onclick="adminView.setDefaultFirm('${f.id}')">Set Default</button>
                          `}
                        </td>
                        <td style="padding: 12px 16px; text-align: center;">
                          <button class="btn btn-secondary btn-sm" onclick="adminView.showEditFirmModal('${f.id}')"><span>✏️</span> Edit</button>
                        </td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ` : ''}
      `}
    `;
  },

  renderUsers: function(params = {}) {
    return this.renderCompanyTeam({ ...(params || {}), tab: 'users' });
  },

  renderFirms: function(params = {}) {
    return this.renderCompanyTeam({ ...(params || {}), tab: 'profile' });
  },

  showCreateUserModal: async function() {
    const firmsRes = await app.api('/firms');
    const firms = firmsRes.data || [];

    const bodyHtml = `
      <form id="create-user-form">
        <div class="form-row">
          <div class="form-group" style="flex: 2;">
            <label class="form-label">Assign to Developer Company / Firm *</label>
            <select class="form-control" id="new-user-firm-id" required>
              ${firms.map(f => `
                <option value="${f.id}" ${f.is_default ? 'selected' : ''}>
                  ${app.escapeHtml(f.name)} ${f.is_default ? '(Default Primary)' : ''}
                </option>
              `).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">System Access Role *</label>
            <select class="form-control" id="new-user-role" required onchange="adminView.onRoleSelectChanged(this.value)">
              <option value="admin">👑 Company Administrator</option>
              <option value="engineer" selected>👷‍♂️ Site Engineer</option>
              <option value="director_accountant">💼 Director / Senior Accountant</option>
              <option value="contractor">🏗️ Contractor / Vendor Partner</option>
            </select>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Full Name *</label>
            <input type="text" class="form-control" id="new-user-name" placeholder="e.g. Er. Sunil Rao" required>
          </div>
          <div class="form-group">
            <label class="form-label">Official Email Address *</label>
            <input type="email" class="form-control" id="new-user-email" placeholder="e.g. sunil@twishhbuild.com" required>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Initial Password *</label>
            <input type="password" class="form-control" id="new-user-password" value="password123" required>
          </div>
          <div class="form-group">
            <label class="form-label">Contact Phone Number</label>
            <input type="text" class="form-control" id="new-user-phone" placeholder="e.g. +91 98220 12345">
          </div>
        </div>

        <div class="form-row" id="contractor-fields-row" style="display: none;">
          <div class="form-group">
            <label class="form-label">Contractor Vendor Firm Name</label>
            <input type="text" class="form-control" id="new-user-firm-name" placeholder="e.g. Balaji Enterprises Waterproofing">
          </div>
          <div class="form-group">
            <label class="form-label">Contractor GSTIN</label>
            <input type="text" class="form-control" id="new-user-gst" placeholder="e.g. 27AABCB1234F1Z5">
          </div>
        </div>

        <div style="margin-top: 10px; padding: 10px 14px; background: rgba(56,189,248,0.08); border: 1px solid rgba(56,189,248,0.25); border-radius: 8px; font-size: 12px; color: var(--text-secondary);">
          ℹ️ <strong>Multi-Company Note:</strong> Users will have access to projects and billing records belonging to their assigned developer company.
        </div>
      </form>
    `;

    app.openModal('➕ Add New System User', bodyHtml, 'Create User', async () => {
      const firm_id = document.getElementById('new-user-firm-id')?.value;
      const role_code = document.getElementById('new-user-role')?.value;
      const name = document.getElementById('new-user-name')?.value.trim();
      const email = document.getElementById('new-user-email')?.value.trim();
      const password = document.getElementById('new-user-password')?.value.trim();
      const phone = document.getElementById('new-user-phone')?.value.trim();
      const firm_name = document.getElementById('new-user-firm-name')?.value.trim();
      const gst_no = document.getElementById('new-user-gst')?.value.trim();

      if (!name || !email || !role_code) {
        app.showToast('Please fill all required fields (Name, Email, Role)', 'warning');
        return;
      }

      const res = await app.api('/users', 'POST', {
        firm_id,
        role_code,
        name,
        email,
        password: password || 'password123',
        phone,
        firm_name,
        gst_no,
        operator_id: app.currentUser?.id || 'ADMIN',
        operator_name: app.currentUser?.name || 'Administrator'
      });

      if (res.success) {
        app.closeModal();
        app.showToast(`User "${name}" created successfully!`, 'success');
        adminView.renderUsers();
      } else {
        app.showToast(res.message || 'Failed to create user', 'danger');
      }
    }, 'modal-lg');
  },

  onRoleSelectChanged: function(roleCode) {
    const contRow = document.getElementById('contractor-fields-row');
    if (contRow) {
      contRow.style.display = roleCode === 'contractor' ? 'grid' : 'none';
    }
  },

  showEditUserModal: async function(userId) {
    const [usersRes, firmsRes] = await Promise.all([
      app.api('/users'),
      app.api('/firms')
    ]);

    const user = (usersRes.data || []).find(u => u.id === userId);
    if (!user) return;
    const firms = firmsRes.data || [];

    const bodyHtml = `
      <form id="edit-user-form">
        <div class="form-row">
          <div class="form-group" style="flex: 2;">
            <label class="form-label">Assigned Developer Company / Firm *</label>
            <select class="form-control" id="edit-user-firm-id" required>
              ${firms.map(f => `
                <option value="${f.id}" ${f.id === user.firm_id ? 'selected' : ''}>
                  ${app.escapeHtml(f.name)} ${f.is_default ? '(Default Primary)' : ''}
                </option>
              `).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Access Role *</label>
            <select class="form-control" id="edit-user-role" required ${user.id === 'USR-001' ? 'disabled' : ''}>
              <option value="admin" ${user.role_code === 'admin' ? 'selected' : ''}>👑 Company Administrator</option>
              <option value="engineer" ${user.role_code === 'engineer' ? 'selected' : ''}>👷‍♂️ Site Engineer</option>
              <option value="director_accountant" ${user.role_code === 'director_accountant' ? 'selected' : ''}>💼 Director / Senior Accountant</option>
              <option value="contractor" ${user.role_code === 'contractor' ? 'selected' : ''}>🏗️ Contractor / Vendor Partner</option>
            </select>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Full Name *</label>
            <input type="text" class="form-control" id="edit-user-name" value="${app.escapeHtml(user.name)}" required>
          </div>
          <div class="form-group">
            <label class="form-label">Official Email Address *</label>
            <input type="email" class="form-control" id="edit-user-email" value="${app.escapeHtml(user.email)}" required ${user.id === 'USR-001' ? 'readonly' : ''}>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Contact Phone Number</label>
            <input type="text" class="form-control" id="edit-user-phone" value="${app.escapeHtml(user.phone || '')}">
          </div>
          <div class="form-group">
            <label class="form-label">Vendor Firm Name (Contractor)</label>
            <input type="text" class="form-control" id="edit-user-firm-name" value="${app.escapeHtml(user.firm_name || '')}">
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Tax ID / GSTIN</label>
            <input type="text" class="form-control" id="edit-user-gst" value="${app.escapeHtml(user.gst_no || '')}">
          </div>
        </div>
      </form>
    `;

    app.openModal(`Edit User: ${user.name}`, bodyHtml, 'Save Changes', async () => {
      const firm_id = document.getElementById('edit-user-firm-id')?.value;
      const role_code = document.getElementById('edit-user-role')?.value;
      const name = document.getElementById('edit-user-name')?.value.trim();
      const email = document.getElementById('edit-user-email')?.value.trim();
      const phone = document.getElementById('edit-user-phone')?.value.trim();
      const firm_name = document.getElementById('edit-user-firm-name')?.value.trim();
      const gst_no = document.getElementById('edit-user-gst')?.value.trim();

      if (!name || !email) {
        app.showToast('Please provide name and email', 'warning');
        return;
      }

      const res = await app.api(`/users/${userId}`, 'PUT', {
        firm_id,
        role_code,
        name,
        email,
        phone,
        firm_name,
        gst_no,
        operator_id: app.currentUser?.id || 'ADMIN',
        operator_name: app.currentUser?.name || 'Administrator'
      });

      if (res.success) {
        app.closeModal();
        app.showToast('User profile updated successfully!', 'success');
        adminView.renderUsers();
      } else {
        app.showToast(res.message || 'Failed to update user', 'danger');
      }
    }, 'modal-lg');
  },

  showChangeUserPasswordModal: function(userId, userName) {
    const bodyHtml = `
      <form id="change-user-pwd-form">
        <div class="form-group">
          <label class="form-label">Set New Password for <strong>${app.escapeHtml(userName)}</strong> *</label>
          <input type="password" class="form-control" id="admin-user-new-pwd" placeholder="Enter new password (min 6 characters)" required>
        </div>
        <div style="font-size: 11.5px; color: var(--text-muted); margin-top: 6px;">
          The user will be required to use this new password on next sign in.
        </div>
      </form>
    `;

    app.openModal(`Reset Password: ${userName}`, bodyHtml, 'Set Password', async () => {
      const password = document.getElementById('admin-user-new-pwd')?.value.trim();
      if (!password || password.length < 6) {
        app.showToast('Password must be at least 6 characters', 'warning');
        return;
      }

      const res = await app.api(`/users/${userId}`, 'PUT', {
        password,
        operator_id: app.currentUser?.id || 'ADMIN',
        operator_name: app.currentUser?.name || 'Administrator'
      });

      if (res.success) {
        app.closeModal();
        app.showToast(`Password updated for ${userName}!`, 'success');
      } else {
        app.showToast(res.message || 'Failed to reset password', 'danger');
      }
    });
  },

  deleteUser: async function(userId, userName) {
    if (!confirm(`Are you sure you want to remove user "${userName}" from the system?`)) return;
    const res = await app.api(`/users/${userId}`, 'DELETE');
    if (res.success) {
      app.showToast(`User "${userName}" removed`, 'info');
      adminView.renderUsers();
    } else {
      app.showToast(res.message || 'Failed to delete user', 'danger');
    }
  }
};
