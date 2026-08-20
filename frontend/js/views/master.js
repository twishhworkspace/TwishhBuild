/**
 * TwishhBuild - Master Admin Platform Analytics & Tenant Control Console
 */
const MasterView = {
  // 1. RENDER PLATFORM ANALYTICS DASHBOARD
  renderAnalytics: async function() {
    const content = document.getElementById('app-content');
    const title = document.getElementById('page-title');
    const subtitle = document.getElementById('page-subtitle');
    const actions = document.getElementById('header-actions');

    title.innerText = 'Platform Analytics & Control Hub';
    subtitle.innerText = 'Global executive analytics, cross-tenant activity, and platform oversight';
    actions.innerHTML = `
      <button class="btn btn-secondary btn-sm" onclick="MasterView.renderAnalytics()">
        <span>🔄</span> Refresh Analytics
      </button>
      <button class="btn btn-primary btn-sm" onclick="app.navigate('master-companies')">
        <span>🏢</span> Manage Companies
      </button>
    `;

    content.innerHTML = `<div class="loading-state"><span>⏳</span> Loading Platform Analytics...</div>`;

    try {
      const res = await app.api('/auth/platform-analytics');
      if (!res.success || !res.data) {
        content.innerHTML = `<div class="alert alert-danger">Failed to load platform analytics.</div>`;
        return;
      }

      const { metrics, companies, company_admins, recent_activity } = res.data;

      content.innerHTML = `
        <!-- TOP EXECUTIVE KPIS -->
        <div class="stats-grid" style="grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); margin-bottom: 24px;">
          <div class="stat-card" style="border-left: 4px solid #f59e0b;">
            <div class="stat-icon" style="background: rgba(245, 158, 11, 0.15); color: #f59e0b;">🏢</div>
            <div class="stat-info">
              <div class="stat-label">REGISTERED COMPANIES</div>
              <div class="stat-value" style="color: #f59e0b;">${metrics.total_companies}</div>
              <div class="stat-trend positive">Active Workspaces</div>
            </div>
          </div>

          <div class="stat-card" style="border-left: 4px solid #38bdf8;">
            <div class="stat-icon" style="background: rgba(56, 189, 248, 0.15); color: #38bdf8;">👥</div>
            <div class="stat-info">
              <div class="stat-label">TOTAL SYSTEM USERS</div>
              <div class="stat-value" style="color: #38bdf8;">${metrics.total_users}</div>
              <div class="stat-trend positive">Across All Workspaces</div>
            </div>
          </div>

          <div class="stat-card" style="border-left: 4px solid #10b981;">
            <div class="stat-icon" style="background: rgba(16, 185, 129, 0.15); color: #10b981;">👑</div>
            <div class="stat-info">
              <div class="stat-label">COMPANY ADMINS</div>
              <div class="stat-value" style="color: #10b981;">${metrics.total_company_admins}</div>
              <div class="stat-trend positive">Workspace Owners</div>
            </div>
          </div>

          <div class="stat-card" style="border-left: 4px solid #818cf8;">
            <div class="stat-icon" style="background: rgba(129, 140, 248, 0.15); color: #818cf8;">🏗️</div>
            <div class="stat-info">
              <div class="stat-label">PROJECTS & WORK ORDERS</div>
              <div class="stat-value" style="color: #818cf8;">${metrics.total_projects} / ${metrics.total_work_orders}</div>
              <div class="stat-trend positive">Platform Construction Jobs</div>
            </div>
          </div>

          <div class="stat-card" style="border-left: 4px solid #ec4899;">
            <div class="stat-icon" style="background: rgba(236, 72, 153, 0.15); color: #ec4899;">💰</div>
            <div class="stat-info">
              <div class="stat-label">TOTAL PLATFORM BILLED</div>
              <div class="stat-value" style="color: #ec4899; font-size: 20px;">${app.formatCurrency(metrics.total_platform_billed)}</div>
              <div class="stat-trend positive">Approved Bill Ledger</div>
            </div>
          </div>
        </div>

        <!-- 2-COLUMN ANALYTICS & ACTIVITY -->
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 24px;">
          <!-- Left: User Distribution Breakdown -->
          <div class="card">
            <div class="card-header">
              <h3 class="card-title">📊 User Role Distribution</h3>
            </div>
            <div class="card-body">
              <div style="display: flex; flex-direction: column; gap: 14px;">
                <div>
                  <div style="display: flex; justify-content: space-between; font-size: 13px; font-weight: 600; margin-bottom: 6px;">
                    <span>👑 Company Administrators</span>
                    <span>${metrics.total_company_admins} users</span>
                  </div>
                  <div style="background: rgba(255,255,255,0.08); height: 8px; border-radius: 4px; overflow: hidden;">
                    <div style="background: #10b981; height: 100%; width: ${metrics.total_users ? (metrics.total_company_admins/metrics.total_users*100) : 0}%;"></div>
                  </div>
                </div>

                <div>
                  <div style="display: flex; justify-content: space-between; font-size: 13px; font-weight: 600; margin-bottom: 6px;">
                    <span>👷‍♂️ Site Project Engineers</span>
                    <span>${metrics.total_engineers} users</span>
                  </div>
                  <div style="background: rgba(255,255,255,0.08); height: 8px; border-radius: 4px; overflow: hidden;">
                    <div style="background: #38bdf8; height: 100%; width: ${metrics.total_users ? (metrics.total_engineers/metrics.total_users*100) : 0}%;"></div>
                  </div>
                </div>

                <div>
                  <div style="display: flex; justify-content: space-between; font-size: 13px; font-weight: 600; margin-bottom: 6px;">
                    <span>💼 Directors & Finance Officers</span>
                    <span>${metrics.total_directors} users</span>
                  </div>
                  <div style="background: rgba(255,255,255,0.08); height: 8px; border-radius: 4px; overflow: hidden;">
                    <div style="background: #818cf8; height: 100%; width: ${metrics.total_users ? (metrics.total_directors/metrics.total_users*100) : 0}%;"></div>
                  </div>
                </div>

                <div>
                  <div style="display: flex; justify-content: space-between; font-size: 13px; font-weight: 600; margin-bottom: 6px;">
                    <span>🏗️ Contractor & Vendor Partners</span>
                    <span>${metrics.total_contractors} users</span>
                  </div>
                  <div style="background: rgba(255,255,255,0.08); height: 8px; border-radius: 4px; overflow: hidden;">
                    <div style="background: #f59e0b; height: 100%; width: ${metrics.total_users ? (metrics.total_contractors/metrics.total_users*100) : 0}%;"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Right: Platform Health & Quick Control -->
          <div class="card">
            <div class="card-header">
              <h3 class="card-title">🛡️ Security & Multi-Tenant Isolation Health</h3>
            </div>
            <div class="card-body">
              <div style="display: flex; flex-direction: column; gap: 12px; font-size: 13px;">
                <div style="display: flex; align-items: center; justify-content: space-between; padding: 10px; background: rgba(16,185,129,0.08); border: 1px solid rgba(16,185,129,0.2); border-radius: 8px;">
                  <span style="font-weight: 600; color: #10b981;">● Multi-Tenant Cross-Isolation</span>
                  <span class="badge badge-success">ACTIVE & SECURE</span>
                </div>
                <div style="display: flex; align-items: center; justify-content: space-between; padding: 10px; background: rgba(56,189,248,0.08); border: 1px solid rgba(56,189,248,0.2); border-radius: 8px;">
                  <span style="font-weight: 600; color: #38bdf8;">● Immutable Audit Trail Engine</span>
                  <span class="badge badge-info">OPERATIONAL</span>
                </div>
                <div style="display: flex; align-items: center; justify-content: space-between; padding: 10px; background: rgba(245,158,11,0.08); border: 1px solid rgba(245,158,11,0.2); border-radius: 8px;">
                  <span style="font-weight: 600; color: #f59e0b;">● Master Credential Override</span>
                  <button class="btn btn-outline btn-sm" onclick="app.navigate('master-admins')" style="padding: 4px 10px; font-size: 11.5px;">
                    Manage Admins ➔
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- RECENT REGISTERED COMPANIES -->
        <div class="card">
          <div class="card-header" style="display: flex; justify-content: space-between; align-items: center;">
            <h3 class="card-title">🏢 Registered Developer Companies & Workspaces</h3>
            <button class="btn btn-outline btn-sm" onclick="app.navigate('master-companies')">
              View All (${companies.length}) ➔
            </button>
          </div>
          <div class="card-body" style="padding: 0;">
            ${companies.length === 0 ? `
              <div style="padding: 40px; text-align: center; color: var(--text-muted);">
                <div style="font-size: 32px; margin-bottom: 8px;">🏢</div>
                <div style="font-weight: 700; font-size: 15px;">No Tenant Companies Registered Yet</div>
                <div style="font-size: 13px; margin-top: 4px;">Companies registering via the landing page Quick Start will appear here automatically.</div>
              </div>
            ` : `
              <div class="table-responsive">
                <table class="table">
                  <thead>
                    <tr>
                      <th>COMPANY WORKSPACE</th>
                      <th>ADMINISTRATOR</th>
                      <th>PROJECTS</th>
                      <th>USERS</th>
                      <th>STATUS</th>
                      <th>ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${companies.slice(0, 5).map(c => `
                      <tr>
                        <td>
                          <div style="font-weight: 700; color: var(--text-primary);">${c.name}</div>
                          <div style="font-size: 11px; color: var(--text-muted);">${c.city || 'India'} • GST: ${c.gst_no || 'Pending'}</div>
                        </td>
                        <td>
                          <div style="font-weight: 600;">${c.admin_name}</div>
                          <div style="font-size: 11.5px; color: var(--text-muted); font-family: var(--font-mono);">${c.admin_email}</div>
                        </td>
                        <td><span class="badge badge-info">${c.projects_count} Projects</span></td>
                        <td><span class="badge badge-secondary">${c.users_count} Users</span></td>
                        <td>
                          <span class="badge ${c.status === 'SUSPENDED' ? 'badge-danger' : 'badge-success'}">
                            ${c.status || 'ACTIVE'}
                          </span>
                        </td>
                        <td>
                          ${c.admin_id ? `
                            <button class="btn btn-outline btn-sm" onclick="MasterView.openResetPasswordModal('${c.admin_id}', '${c.admin_name}', '${c.admin_email}')" title="Reset Admin Password">
                              <span>🔑</span> Reset Password
                            </button>
                          ` : '-'}
                        </td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            `}
          </div>
        </div>
      `;
    } catch (err) {
      content.innerHTML = `<div class="alert alert-danger">Error loading analytics: ${err.message}</div>`;
    }
  },

  // 2. RENDER COMPANIES WORKSPACES
  renderCompanies: async function() {
    const content = document.getElementById('app-content');
    const title = document.getElementById('page-title');
    const subtitle = document.getElementById('page-subtitle');
    const actions = document.getElementById('header-actions');

    title.innerText = 'Tenant Companies & Workspaces';
    subtitle.innerText = 'Manage registered developer firms, workspace access status, and company profiles';
    actions.innerHTML = `
      <button class="btn btn-secondary btn-sm" onclick="MasterView.renderCompanies()">
        <span>🔄</span> Refresh
      </button>
      <button class="btn btn-primary btn-sm" onclick="app.navigate('master-admins')">
        <span>🔑</span> Manage Admin Credentials
      </button>
    `;

    content.innerHTML = `<div class="loading-state"><span>⏳</span> Loading Companies...</div>`;

    try {
      const res = await app.api('/auth/platform-analytics');
      if (!res.success || !res.data) {
        content.innerHTML = `<div class="alert alert-danger">Failed to load companies.</div>`;
        return;
      }

      const { companies } = res.data;

      content.innerHTML = `
        <div class="card">
          <div class="card-header" style="display: flex; justify-content: space-between; align-items: center;">
            <h3 class="card-title">All Registered Tenant Companies (${companies.length})</h3>
          </div>
          <div class="card-body" style="padding: 0;">
            ${companies.length === 0 ? `
              <div style="padding: 50px; text-align: center; color: var(--text-muted);">
                <div style="font-size: 36px; margin-bottom: 8px;">🏢</div>
                <div style="font-weight: 700; font-size: 16px;">No Companies Registered Yet</div>
                <div style="font-size: 13px; margin-top: 4px;">New developer workspaces registered via the Quick Start form will be listed here.</div>
              </div>
            ` : `
              <div class="table-responsive">
                <table class="table">
                  <thead>
                    <tr>
                      <th>COMPANY NAME & DETAILS</th>
                      <th>PRIMARY ADMINISTRATOR</th>
                      <th>WORKLOAD</th>
                      <th>WORKSPACE STATUS</th>
                      <th>MASTER CONTROLS</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${companies.map(c => `
                      <tr>
                        <td>
                          <div style="font-weight: 800; font-size: 14.5px; color: var(--text-primary);">${c.name}</div>
                          <div style="font-size: 11.5px; color: var(--text-muted); margin-top: 2px;">
                            ${c.address || ''} • ${c.city || ''} ${c.state || ''}
                          </div>
                          <div style="font-size: 11px; color: #d97706; margin-top: 2px; font-family: var(--font-mono);">
                            GST: ${c.gst_no || 'Unregistered'} • ID: ${c.id}
                          </div>
                        </td>
                        <td>
                          <div style="font-weight: 700;">${c.admin_name}</div>
                          <div style="font-size: 12px; color: var(--text-muted); font-family: var(--font-mono);">${c.admin_email}</div>
                          <div style="font-size: 11px; color: var(--text-muted);">${c.admin_phone || ''}</div>
                        </td>
                        <td>
                          <div style="display: flex; gap: 6px; flex-wrap: wrap;">
                            <span class="badge badge-info">${c.projects_count} Projects</span>
                            <span class="badge badge-primary">${c.work_orders_count} Work Orders</span>
                            <span class="badge badge-secondary">${c.users_count} Users</span>
                          </div>
                        </td>
                        <td>
                          <span class="badge ${c.status === 'SUSPENDED' ? 'badge-danger' : 'badge-success'}" style="font-size: 11px; padding: 4px 8px;">
                            ${c.status || 'ACTIVE'}
                          </span>
                        </td>
                        <td>
                          <div style="display: flex; gap: 6px; flex-wrap: wrap;">
                            ${c.admin_id ? `
                              <button class="btn btn-secondary btn-sm" onclick="MasterView.openEditAdminModal('${c.admin_id}')" title="Edit Admin Profile & Company Info">
                                <span>✏️</span> Edit Admin
                              </button>
                              <button class="btn btn-primary btn-sm" onclick="MasterView.openResetPasswordModal('${c.admin_id}', '${c.admin_name}', '${c.admin_email}')" title="Reset Password for this Company Admin">
                                <span>🔑</span> Password
                              </button>
                            ` : ''}
                            <button class="btn btn-outline btn-sm" onclick="MasterView.toggleCompanyStatus('${c.id}', '${c.name}', '${c.status}')" title="Toggle Active / Suspended State">
                              <span>${c.status === 'SUSPENDED' ? '▶️ Activate' : '⏸️ Suspend'}</span>
                            </button>
                            <button class="btn btn-danger btn-sm" onclick="MasterView.deleteCompany('${c.id}', '${c.name}')" title="Delete Company Workspace">
                              <span>🗑️</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            `}
          </div>
        </div>
      `;
    } catch (err) {
      content.innerHTML = `<div class="alert alert-danger">Error: ${err.message}</div>`;
    }
  },

  // 3. RENDER COMPANY ADMINS & CREDENTIALS
  renderAdmins: async function() {
    const content = document.getElementById('app-content');
    const title = document.getElementById('page-title');
    const subtitle = document.getElementById('page-subtitle');
    const actions = document.getElementById('header-actions');

    title.innerText = 'Company Admins & Credential Control';
    subtitle.innerText = 'Edit company admin details, reset passwords, and manage administrator accounts';
    actions.innerHTML = `
      <button class="btn btn-secondary btn-sm" onclick="MasterView.renderAdmins()">
        <span>🔄</span> Refresh
      </button>
    `;

    content.innerHTML = `<div class="loading-state"><span>⏳</span> Loading Company Admins...</div>`;

    try {
      const res = await app.api('/auth/platform-analytics');
      if (!res.success || !res.data) {
        content.innerHTML = `<div class="alert alert-danger">Failed to load company admins.</div>`;
        return;
      }

      const { company_admins } = res.data;

      content.innerHTML = `
        <div class="card">
          <div class="card-header" style="display: flex; justify-content: space-between; align-items: center;">
            <h3 class="card-title">Company Administrators (${company_admins.length})</h3>
          </div>
          <div class="card-body" style="padding: 0;">
            ${company_admins.length === 0 ? `
              <div style="padding: 50px; text-align: center; color: var(--text-muted);">
                <div style="font-size: 36px; margin-bottom: 8px;">👑</div>
                <div style="font-weight: 700; font-size: 16px;">No Company Admins Found</div>
                <div style="font-size: 13px; margin-top: 4px;">Company Admins will appear here as new companies register.</div>
              </div>
            ` : `
              <div class="table-responsive">
                <table class="table">
                  <thead>
                    <tr>
                      <th>ADMINISTRATOR</th>
                      <th>ASSIGNED COMPANY</th>
                      <th>PHONE NUMBER</th>
                      <th>REGISTRATION DATE</th>
                      <th>ADMIN ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${company_admins.map(adm => `
                      <tr>
                        <td>
                          <div style="display: flex; align-items: center; gap: 10px;">
                            <div style="font-size: 24px;">${adm.avatar || '👨‍💼'}</div>
                            <div>
                              <div style="font-weight: 700; color: var(--text-primary);">${adm.name}</div>
                              <div style="font-size: 12px; color: var(--text-muted); font-family: var(--font-mono);">${adm.email}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div style="font-weight: 700; color: #d97706;">${adm.firm_name}</div>
                        </td>
                        <td>
                          <div style="font-size: 12.5px;">${adm.phone || 'N/A'}</div>
                        </td>
                        <td>
                          <div style="font-size: 12px; color: var(--text-muted);">${app.formatDate(adm.created_at)}</div>
                        </td>
                        <td>
                          <div style="display: flex; gap: 6px;">
                            <button class="btn btn-secondary btn-sm" onclick="MasterView.openEditAdminModal('${adm.id}')" title="Edit Admin Details & Contact Info">
                              <span>✏️</span> Edit Details
                            </button>
                            <button class="btn btn-primary btn-sm" onclick="MasterView.openResetPasswordModal('${adm.id}', '${adm.name}', '${adm.email}')" title="Reset Password">
                              <span>🔑</span> Reset Password
                            </button>
                          </div>
                        </td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            `}
          </div>
        </div>
      `;
    } catch (err) {
      content.innerHTML = `<div class="alert alert-danger">Error: ${err.message}</div>`;
    }
  },

  // 4. RENDER GLOBAL USERS DIRECTORY
  renderUsers: async function() {
    const content = document.getElementById('app-content');
    const title = document.getElementById('page-title');
    const subtitle = document.getElementById('page-subtitle');
    const actions = document.getElementById('header-actions');

    title.innerText = 'Global Users Directory';
    subtitle.innerText = 'Full directory of all platform users across all registered developer companies';
    actions.innerHTML = `
      <button class="btn btn-secondary btn-sm" onclick="MasterView.renderUsers()">
        <span>🔄</span> Refresh
      </button>
    `;

    content.innerHTML = `<div class="loading-state"><span>⏳</span> Loading Users...</div>`;

    try {
      const res = await app.api('/users');
      if (!res.success) {
        content.innerHTML = `<div class="alert alert-danger">Failed to load users.</div>`;
        return;
      }

      const users = res.data || [];

      content.innerHTML = `
        <div class="card">
          <div class="card-header" style="display: flex; justify-content: space-between; align-items: center;">
            <h3 class="card-title">All Platform Users (${users.length})</h3>
          </div>
          <div class="card-body" style="padding: 0;">
            <div class="table-responsive">
              <table class="table" style="width: 100%;">
                <thead>
                  <tr>
                    <th style="min-width: 220px; padding: 12px 16px;">USER PROFILE</th>
                    <th style="min-width: 160px; padding: 12px 16px;">ROLE</th>
                    <th style="min-width: 180px; padding: 12px 16px;">COMPANY WORKSPACE</th>
                    <th style="min-width: 150px; padding: 12px 16px;">CONTACT PHONE</th>
                    <th style="min-width: 160px; padding: 12px 16px;">ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  ${users.map(u => `
                    <tr>
                      <td style="padding: 14px 16px;">
                        <div style="display: flex; align-items: center; gap: 12px;">
                          <div style="font-size: 22px; width: 36px; height: 36px; display: flex; align-items: center; justify-content: center; background: rgba(255,255,255,0.06); border-radius: 8px; flex-shrink: 0;">${u.avatar || '👤'}</div>
                          <div>
                            <div style="font-weight: 700; color: var(--text-primary); font-size: 13.5px;">${u.name}</div>
                            <div style="font-size: 11.5px; color: var(--text-muted); font-family: var(--font-mono); margin-top: 2px;">${u.email}</div>
                          </div>
                        </div>
                      </td>
                      <td style="padding: 14px 16px;">
                        <span class="badge ${
                          u.role_code === 'master_admin' ? 'badge-danger' :
                          u.role_code === 'admin' ? 'badge-warning' :
                          u.role_code === 'engineer' ? 'badge-info' :
                          u.role_code === 'director_accountant' ? 'badge-primary' : 'badge-secondary'
                        }" style="padding: 4px 10px; font-size: 11px; font-weight: 700; display: inline-flex; align-items: center; gap: 4px;">
                          ${u.role_code === 'master_admin' ? '⚡ Master Admin' :
                            u.role_code === 'admin' ? '👑 Company Admin' :
                            u.role_code === 'engineer' ? '👷‍♂️ Site Engineer' :
                            u.role_code === 'director_accountant' ? '💼 Finance Director' : '🏗️ Contractor'}
                        </span>
                      </td>
                      <td style="padding: 14px 16px;">
                        <div style="font-weight: 600; font-size: 13px; color: var(--text-primary);">${u.company_name || u.firm_name || 'Twishh Global Platform'}</div>
                      </td>
                      <td style="padding: 14px 16px;">
                        <div style="font-size: 13px; font-weight: 600; font-family: var(--font-mono); color: var(--text-primary);">${u.phone || '8805132884'}</div>
                      </td>
                      <td style="padding: 14px 16px;">
                        ${u.id !== 'USR-001' ? `
                          <div style="display: flex; gap: 6px;">
                            <button class="btn btn-secondary btn-sm" onclick="MasterView.openEditAdminModal('${u.id}')" title="Edit User Details">
                              <span>✏️</span> Edit
                            </button>
                            <button class="btn btn-outline btn-sm" onclick="MasterView.openResetPasswordModal('${u.id}', '${u.name}', '${u.email}')" title="Reset Password">
                              <span>🔑</span> Password
                            </button>
                          </div>
                        ` : '<span class="badge badge-secondary" style="font-size: 10.5px; opacity: 0.85;">🔒 Protected Master</span>'}
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      `;
    } catch (err) {
      content.innerHTML = `<div class="alert alert-danger">Error: ${err.message}</div>`;
    }
  },

  // 5. MASTER ADMIN EDIT ADMIN / USER MODAL
  openEditAdminModal: async function(userId) {
    const [usersRes, firmsRes] = await Promise.all([
      app.api('/users'),
      app.api('/firms')
    ]);
    const user = (usersRes.data || []).find(u => u.id === userId);
    if (!user) {
      app.showToast('User record not found', 'warning');
      return;
    }
    const firms = firmsRes.data || [];

    const bodyHtml = `
      <form id="master-edit-admin-form" onsubmit="event.preventDefault()">
        <div style="padding: 12px; background: rgba(56,189,248,0.08); border: 1px solid rgba(56,189,248,0.25); border-radius: 8px; margin-bottom: 16px;">
          <div style="font-size: 13px; font-weight: 700; color: #38bdf8;">Master Superadmin Override: ${app.escapeHtml(user.name)}</div>
          <div style="font-size: 12px; color: var(--text-secondary); margin-top: 2px;">
            Role: <strong>${user.role_code === 'admin' ? 'Company Admin' : user.role_code}</strong> • User ID: <span class="mono">${user.id}</span>
          </div>
        </div>

        <div class="form-row" style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px;">
          <div class="form-group">
            <label class="form-label" style="font-weight: 700;">Full Name *</label>
            <input type="text" class="form-control" id="master-edit-name" value="${app.escapeHtml(user.name)}" required>
          </div>
          <div class="form-group">
            <label class="form-label" style="font-weight: 700;">Contact Phone Number</label>
            <input type="text" class="form-control" id="master-edit-phone" value="${app.escapeHtml(user.phone || '')}" placeholder="e.g. 8805132884">
          </div>
        </div>

        <div class="form-row" style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-top: 12px;">
          <div class="form-group">
            <label class="form-label" style="font-weight: 700;">Official Email Address *</label>
            <input type="email" class="form-control" id="master-edit-email" value="${app.escapeHtml(user.email)}" required ${user.id === 'USR-001' ? 'readonly' : ''}>
          </div>
          <div class="form-group">
            <label class="form-label" style="font-weight: 700;">Assigned Company / Workspace</label>
            <select class="form-control" id="master-edit-firm-id">
              <option value="">-- Independent / Default --</option>
              ${firms.map(f => `
                <option value="${f.id}" ${f.id === user.firm_id ? 'selected' : ''}>
                  ${app.escapeHtml(f.name)} ${f.is_default ? '(Default Primary)' : ''}
                </option>
              `).join('')}
            </select>
          </div>
        </div>

        <div class="form-row" style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-top: 12px;">
          <div class="form-group">
            <label class="form-label" style="font-weight: 700;">Company / Firm Name (Display)</label>
            <input type="text" class="form-control" id="master-edit-firm-name" value="${app.escapeHtml(user.firm_name || '')}" placeholder="e.g. Sankalp Group">
          </div>
          <div class="form-group">
            <label class="form-label" style="font-weight: 700;">Tax ID / GSTIN</label>
            <input type="text" class="form-control mono" id="master-edit-gst" value="${app.escapeHtml(user.gst_no || '')}" placeholder="e.g. 27AAAAA0000A1Z5">
          </div>
        </div>

        <div class="form-group" style="margin-top: 14px;">
          <label class="form-label" style="font-weight: 700;">Reset Password (Optional)</label>
          <input type="password" class="form-control" id="master-edit-password" placeholder="Leave blank to keep existing password" autocomplete="new-password">
          <div style="font-size: 11.5px; color: var(--text-muted); margin-top: 4px;">
            Entering a new password here will immediately overwrite the administrator's password credentials.
          </div>
        </div>
      </form>
    `;

    app.openModal(`✏️ Edit Administrator: ${user.name}`, bodyHtml, 'Save Changes', async () => {
      const name = document.getElementById('master-edit-name')?.value.trim();
      const phone = document.getElementById('master-edit-phone')?.value.trim();
      const email = document.getElementById('master-edit-email')?.value.trim();
      const firm_id = document.getElementById('master-edit-firm-id')?.value;
      const firm_name = document.getElementById('master-edit-firm-name')?.value.trim();
      const gst_no = document.getElementById('master-edit-gst')?.value.trim();
      const password = document.getElementById('master-edit-password')?.value.trim();

      if (!name || !email) {
        app.showToast('Please provide name and email', 'warning');
        return;
      }

      const selectedFirm = firms.find(f => f.id === firm_id);
      const payload = {
        name,
        phone,
        email,
        firm_id: firm_id || null,
        firm_name: firm_name || (selectedFirm ? selectedFirm.name : ''),
        gst_no,
        operator_id: 'USR-001',
        operator_name: 'Master Admin'
      };
      if (password) {
        if (password.length < 6) {
          app.showToast('Password must be at least 6 characters', 'warning');
          return;
        }
        payload.password = password;
      }

      const res = await app.api(`/users/${userId}`, 'PUT', payload);
      if (res.success) {
        app.closeModal();
        app.showToast(`Details updated for "${name}"!`, 'success');
        if (app.currentRoute === 'master-admins') MasterView.renderAdmins();
        else if (app.currentRoute === 'master-companies') MasterView.renderCompanies();
        else MasterView.renderUsers();
      } else {
        app.showToast(res.message || 'Failed to update user', 'danger');
      }
    }, 'modal-lg');
  },

  // 6. OPEN RESET PASSWORD MODAL
  openResetPasswordModal: function(userId, userName, userEmail) {
    const modalBody = document.getElementById('app-modal-body');
    const modalTitle = document.getElementById('app-modal-title');
    const confirmBtn = document.getElementById('app-modal-confirm-btn');

    modalTitle.innerText = `🔑 Reset Credentials: ${userName}`;
    confirmBtn.innerText = 'Update Password';
    confirmBtn.className = 'btn btn-primary';

    modalBody.innerHTML = `
      <form id="master-reset-pass-form" onsubmit="event.preventDefault()">
        <div style="padding: 12px; background: rgba(245, 158, 11, 0.1); border: 1px solid rgba(245, 158, 11, 0.25); border-radius: 8px; margin-bottom: 16px;">
          <div style="font-size: 13px; font-weight: 700; color: #f59e0b;">Master Admin Credential Override</div>
          <div style="font-size: 12px; color: var(--text-secondary); margin-top: 2px;">
            Target Account: <strong>${userName}</strong> (<span class="mono">${userEmail}</span>)
          </div>
        </div>

        <div class="form-group" style="margin-bottom: 16px;">
          <label class="form-label" style="font-weight: 700;">New Secure Password</label>
          <div style="display: flex; gap: 8px;">
            <input type="text" class="form-control" id="master-new-password" placeholder="Enter new password" value="Pass@${Math.floor(1000 + Math.random() * 9000)}" required>
            <button type="button" class="btn btn-secondary btn-sm" onclick="document.getElementById('master-new-password').value = 'Pass@' + Math.floor(1000 + Math.random() * 9000)" title="Generate Random Password">
              <span>🎲</span>
            </button>
          </div>
          <div style="font-size: 11px; color: var(--text-muted); margin-top: 4px;">
            The Company Admin can immediately use this new password to access their workspace portal.
          </div>
        </div>
      </form>
    `;

    confirmBtn.onclick = async () => {
      const newPassword = document.getElementById('master-new-password')?.value.trim();
      if (!newPassword) {
        app.showToast('Please enter a new password.', 'warning');
        return;
      }

      confirmBtn.disabled = true;
      confirmBtn.innerText = 'Updating...';

      try {
        const res = await app.api('/auth/reset-company-admin-password', 'POST', {
          user_id: userId,
          new_password: newPassword,
          operator_id: app.currentUser.id,
          operator_name: app.currentUser.name
        });

        if (res.success) {
          app.closeModal();
          app.showToast(`Password updated for ${userName}! New password: ${newPassword}`, 'success');
          if (app.currentView === 'master-admins') MasterView.renderAdmins();
          else if (app.currentView === 'master-companies') MasterView.renderCompanies();
          else if (app.currentView === 'master-users') MasterView.renderUsers();
        } else {
          app.showToast(res.message || 'Failed to update password', 'danger');
          confirmBtn.disabled = false;
          confirmBtn.innerText = 'Update Password';
        }
      } catch (err) {
        app.showToast('Error: ' + err.message, 'danger');
        confirmBtn.disabled = false;
        confirmBtn.innerText = 'Update Password';
      }
    };

    app.openModal();
  },

  // 7. DELETE COMPANY WORKSPACE
  deleteCompany: async function(firmId, firmName) {
    if (!confirm(`Are you sure you want to permanently delete company "${firmName}" and all associated tenant users? This action cannot be undone.`)) return;

    try {
      const res = await app.api(`/firms/${firmId}`, 'DELETE');
      if (res.success) {
        app.showToast(res.message || `Company "${firmName}" deleted successfully!`, 'success');
        MasterView.renderCompanies();
      } else {
        app.showToast(res.message || 'Failed to delete company', 'danger');
      }
    } catch (err) {
      app.showToast('Error: ' + err.message, 'danger');
    }
  },

  // 8. RESET ENTIRE DATABASE TO CLEAN STATE (MASTER ADMIN ONLY)
  resetToCleanState: async function() {
    if (!confirm('Are you sure you want to completely PURGE all companies, users, projects, and transactions? Only the Master Admin account will be retained.')) return;

    try {
      const res = await app.api('/auth/reset-database', 'POST');
      if (res.success) {
        app.showToast('Database successfully cleared to clean state!', 'success');
        MasterView.renderAnalytics();
      } else {
        app.showToast(res.message || 'Reset failed', 'danger');
      }
    } catch (err) {
      app.showToast('Error: ' + err.message, 'danger');
    }
  }
};
