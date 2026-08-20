/**
 * Audit Trail View Controller
 * Immutable timeline tracking every action across Contractor (V1) -> Engineer (V2) -> Director (V3) -> Payment (V4)
 */

const auditView = {
  renderAuditTrail: async function() {
    const contentEl = document.getElementById('app-content');
    const titleEl = document.getElementById('page-title');
    const subtitleEl = document.getElementById('page-subtitle');
    const headerActions = document.getElementById('header-actions');

    const isMaster = app.currentRole === 'master_admin';

    titleEl.textContent = isMaster 
      ? 'Global Platform Audit Trail & Master Actions'
      : 'Company Audit Trail & Version History';

    subtitleEl.textContent = isMaster
      ? 'Comprehensive event stream capturing tenant setups, admin credential resets, platform security, and cross-company actions.'
      : 'Permanent, tamper-evident chronological event stream. Captures measurement submissions, approvals, and disbursements.';

    headerActions.innerHTML = `
      <div style="display: flex; gap: 8px;">
        <select class="form-control" style="width: 180px; padding: 6px 10px;" id="audit-role-filter" onchange="auditView.filterAuditLogs()">
          <option value="">All Roles</option>
          ${isMaster ? '<option value="Master Admin">⚡ Master Admin Actions</option>' : ''}
          <option value="Admin">👑 Company Admin</option>
          <option value="Engineer">👷‍♂️ Site Engineer</option>
          <option value="Director / Accountant">💼 Director / Accountant</option>
          <option value="Contractor">🏗️ Contractor</option>
        </select>
        <button class="btn btn-secondary btn-sm" onclick="auditView.renderAuditTrail()">
          <span>🔄</span> Refresh
        </button>
      </div>
    `;

    const queryParams = isMaster
      ? '?viewerRole=master_admin'
      : `?viewerRole=${encodeURIComponent(app.currentRole)}${app.activeFirmId && app.activeFirmId !== 'all' ? `&firmId=${encodeURIComponent(app.activeFirmId)}` : ''}`;

    const res = await app.api(`/audit-logs${queryParams}`);
    const logs = res.data || [];

    contentEl.innerHTML = `
      <div class="card" style="margin-bottom: 20px;">
        <div class="card-body" style="padding: 16px 20px; display: flex; justify-content: space-between; align-items: center; background: linear-gradient(135deg, #0b132b 0%, #1c2541 100%); color: #fff; border-radius: var(--radius-lg);">
          <div>
            <div style="font-size: 15px; font-weight: 800; color: #fff;">
              <span>🛡️</span> ${isMaster ? 'Superadmin Platform Audit Stream' : 'Cryptographically Ordered Audit Trail'} (${logs.length} Recorded Events)
            </div>
            <div style="font-size: 12px; color: #cbd5e1; margin-top: 2px;">
              ${isMaster ? 'Confidential platform-level security events and cross-tenant workspace actions.' : 'Captures every measurement submission, dimension verification, variance approval, bill creation, and bank payment release.'}
            </div>
          </div>
          <div style="display: flex; gap: 8px; flex-wrap: wrap;">
            ${isMaster ? '<span class="badge" style="background: rgba(168, 85, 247, 0.2); color: #c084fc; border: 1px solid rgba(168, 85, 247, 0.4);">⚡ Master Only</span>' : ''}
            <span class="badge badge-info">V1: Contractor</span>
            <span class="badge badge-success">V2: Engineer</span>
            <span class="badge badge-warning">V3: Director</span>
            <span class="badge badge-neutral">V4: Payment</span>
          </div>
        </div>
      </div>

      <div class="timeline-container" id="audit-timeline-entries">
        ${logs.length > 0 ? logs.map(log => {
          const isMasterRow = log.role === 'Master Admin' || log.is_master;
          const avatar = isMasterRow ? '⚡' : (log.role === 'Admin' ? '👨‍💼' : log.role === 'Engineer' ? '👷‍♂️' : log.role === 'Contractor' ? '🏗️' : '💼');
          const roleBadgeClass = isMasterRow ? 'badge-primary' : (log.version === 'V1' ? 'badge-info' : log.version === 'V2' ? 'badge-success' : log.version === 'V3' ? 'badge-warning' : 'badge-neutral');

          return `
            <div class="timeline-entry audit-log-row" data-role="${log.role}">
              <div class="timeline-dot" style="${isMasterRow ? 'background: #a855f7; color: #fff;' : ''}">${log.version ? log.version.replace('V', '') : '•'}</div>
              <div class="timeline-card" style="${isMasterRow ? 'border-left: 3px solid #a855f7;' : ''}">
                <div class="timeline-header">
                  <div class="timeline-user-info">
                    <span style="font-size: 16px;">${avatar}</span>
                    <span style="font-weight: 800; font-size: 13.5px; color: var(--text-primary);">${app.escapeHtml(log.user_name)}</span>
                    <span class="user-role-badge" style="font-size: 9.5px; ${isMasterRow ? 'background: rgba(168, 85, 247, 0.15); color: #c084fc;' : ''}">${app.escapeHtml(log.role)}</span>
                    <span class="badge ${roleBadgeClass}">
                      ${isMasterRow ? '⚡ Platform' : log.version}
                    </span>
                  </div>
                  <div class="timeline-time">${app.formatDate(log.timestamp)} • ${new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                </div>

                <div class="timeline-action-title" style="${isMasterRow ? 'color: #c084fc; font-weight: 700;' : ''}">
                  ${app.escapeHtml(log.action)}
                </div>

                <div class="timeline-details">
                  ${app.escapeHtml(log.details)}
                </div>

                <div style="display: flex; gap: 14px; margin-top: 8px; font-size: 11px; color: var(--text-muted); font-family: var(--font-mono);">
                  <span>Entity: <strong>${app.escapeHtml(log.entity)}</strong></span>
                  <span>Ref ID: <strong>${app.escapeHtml(log.entity_id || '')}</strong></span>
                  <span>Log ID: <strong>${app.escapeHtml(log.id)}</strong></span>
                </div>
              </div>
            </div>
          `;
        }).join('') : `
          <div class="card" style="text-align: center; padding: 40px; color: var(--text-muted);">
            No audit logs recorded yet.
          </div>
        `}
      </div>
    `;
  },

  filterAuditLogs: function() {
    const role = document.getElementById('audit-role-filter').value;
    const entries = document.querySelectorAll('.audit-log-row');

    entries.forEach(entry => {
      if (!role || entry.getAttribute('data-role') === role) {
        entry.style.display = 'block';
      } else {
        entry.style.display = 'none';
      }
    });
  }
};
