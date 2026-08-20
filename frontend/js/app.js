/**
 * TwishhBuild - Main Frontend Application Controller
 * Handles State, Routing, API Client, Role Switching, and UI Utilities
 */

const app = {
  // Application State
  currentUser: null,
  currentRole: 'admin',
  currentRoute: 'dashboard',
  routeParams: {},

  // System Persona Directory for role switching
  systemPersonas: {
    admin: {
      id: 'USR-001',
      name: 'Master Admin',
      email: 'twishhworkspace@gmail.com',
      role_code: 'admin',
      role_name: 'Administrator',
      avatar: '👨‍💼',
      firm_name: 'Twishh Workspace'
    }
  },

  // Initialize App
  init: async function() {
    console.log('🏗️ Initializing TwishhBuild Construction Management System...');
    this.initTheme();

    // Attach browser popstate listener for back/forward buttons and hash navigation
    window.addEventListener('popstate', () => {
      const currentHash = window.location.hash.replace(/^#\/?/, '').trim();
      if (currentHash && this.currentUser && currentHash !== this.currentRoute) {
        this.navigate(currentHash, {}, false);
      }
    });
    
    // Check URL query param for direct role launching (e.g. /app?role=engineer)
    const urlParams = new URLSearchParams(window.location.search);
    const paramRole = urlParams.get('role');

    // Check if user has an active authenticated session
    const savedUserStr = localStorage.getItem('twishhbuild_auth_user');
    
    if (savedUserStr && !paramRole) {
      try {
        const user = JSON.parse(savedUserStr);
        // Fetch up-to-date user details from database to reflect any recent edits
        try {
          const freshRes = await this.api('/users');
          const freshUser = (freshRes.data || []).find(u => u.id === user.id || u.email === user.email);
          if (freshUser) {
            user.name = freshUser.name;
            user.email = freshUser.email;
            user.phone = freshUser.phone;
            user.firm_name = freshUser.firm_name;
            user.gst_no = freshUser.gst_no;
            user.role_code = freshUser.role_code;
            user.role_name = freshUser.role_code === 'master_admin' ? 'Master Admin' : freshUser.role_code === 'engineer' ? 'Site Engineer' : freshUser.role_code === 'director_accountant' ? 'Director / Accountant' : freshUser.role_code === 'contractor' ? 'Contractor' : 'Administrator';
            user.avatar = freshUser.avatar || (freshUser.role_code === 'master_admin' ? '⚡' : freshUser.role_code === 'engineer' ? '👷‍♂️' : freshUser.role_code === 'director_accountant' ? '💼' : freshUser.role_code === 'contractor' ? '🏗️' : '👨‍💼');
            localStorage.setItem('twishhbuild_auth_user', JSON.stringify(user));
          }
        } catch (e) {}

        this.currentUser = user;
        this.currentRole = user.role_code;
        this.hideLoginScreen();
        this.updateUserSessionUI();
        this.initSidebarState();
        await this.renderSidebarMenu();

        // Resolve current route on page refresh: check URL Hash first, then localStorage, then role default
        const hashRoute = window.location.hash.replace(/^#\/?/, '').trim();
        const savedRoute = localStorage.getItem('twishhbuild_active_view');
        let savedParams = {};
        try {
          savedParams = JSON.parse(localStorage.getItem('twishhbuild_active_params') || '{}');
        } catch (e) {}

        const roleDefault = user.role_code === 'master_admin' ? 'master-analytics'
          : user.role_code === 'engineer' ? 'assigned-projects'
          : user.role_code === 'director_accountant' ? 'pending-approvals'
          : user.role_code === 'contractor' ? 'my-work-orders'
          : 'dashboard';

        const targetRoute = hashRoute || savedRoute || roleDefault;
        this.navigate(targetRoute, savedParams, true);
        return;
      } catch (e) {
        console.warn('Corrupt saved user session:', e);
      }
    }

    // Show Login Portal
    this.initSidebarState();
    this.showLoginScreen();
  },

  // Show Login Screen (Starts completely blank with no pre-fed credentials)
  showLoginScreen: function() {
    const overlay = document.getElementById('login-portal-overlay');
    if (overlay) overlay.style.display = 'flex';

    const emailInput = document.getElementById('login-email');
    const passwordInput = document.getElementById('login-password');
    const submitBtn = document.getElementById('login-submit-btn');

    if (emailInput) {
      emailInput.value = '';
    }
    if (passwordInput) {
      passwordInput.value = '';
    }
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = `<span>🚀</span> Sign In to Workspace`;
    }
  },

  // Hide Login Screen
  hideLoginScreen: function() {
    const overlay = document.getElementById('login-portal-overlay');
    if (overlay) overlay.style.display = 'none';
  },

  // Handle Login Form Submit - Authenticates and automatically routes to role-specific portal
  handleLoginFormSubmit: async function(e) {
    if (e) e.preventDefault();
    const email = document.getElementById('login-email')?.value.trim();
    const password = document.getElementById('login-password')?.value;
    const submitBtn = document.getElementById('login-submit-btn');

    if (!email || !password) {
      this.showToast('Please enter your work email/username and password.', 'warning');
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = `<span>⏳ Authenticating...</span>`;
    }

    try {
      const res = await this.api('/auth/login', 'POST', { email, password });
      if (res.success && res.user) {
        this.currentUser = res.user;
        this.currentRole = res.user.role_code;
        
        // If tenant user, automatically lock to their firm_id
        if (res.user.firm_id && res.user.id !== 'USR-001') {
          this.activeFirmId = res.user.firm_id;
        } else {
          this.activeFirmId = localStorage.getItem('twishhbuild_active_firm_id') || 'all';
        }
        localStorage.setItem('twishhbuild_active_firm_id', this.activeFirmId);

        localStorage.setItem('twishhbuild_auth_user', JSON.stringify(res.user));
        localStorage.setItem('twishhbuild_token', res.token || 'auth-token');

        this.hideLoginScreen();
        this.updateUserSessionUI();
        await this.renderSidebarMenu();

        // Route directly to their specific role portal based on assigned access
        const roleHomeRoutes = {
          master_admin: 'master-analytics',
          admin: 'dashboard',
          engineer: 'engineer-sites',
          director_accountant: 'approvals',
          contractor: 'contractor-quotations'
        };
        const targetRoute = roleHomeRoutes[res.user.role_code] || 'dashboard';
        this.navigate(targetRoute);

        const roleLabel = res.user.role_code === 'master_admin' ? 'Master Admin Platform Hub'
          : res.user.role_code === 'engineer' ? 'Site Engineer Portal' 
          : res.user.role_code === 'director_accountant' ? 'Director & Finance Approval Portal' 
          : res.user.role_code === 'contractor' ? 'Contractor Vendor Portal' 
          : 'Company Admin Command Center';

        this.showToast(`Welcome, ${res.user.name}! Accessing ${roleLabel}.`, 'success');
      } else {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = `<span>🚀</span> Sign In to Workspace`;
        }
        this.showToast(res.message || 'Login failed. Please verify username/email and password.', 'danger');
      }
    } catch (err) {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = `<span>🚀</span> Sign In to Workspace`;
      }
      this.showToast('Authentication error: ' + err.message, 'danger');
    }
  },

  // Sign Out
  logout: function() {
    localStorage.removeItem('twishhbuild_auth_user');
    localStorage.removeItem('twishhbuild_token');
    this.currentUser = null;
    this.showLoginScreen();
    this.showToast('You have signed out successfully.', 'info');
  },

  // Company Switcher & Scoping State
  activeFirmId: localStorage.getItem('twishhbuild_active_firm_id') || 'all',

  // Update UI Elements with User Session Info
  updateUserSessionUI: function() {
    if (!this.currentUser) return;

    // If user is tied to a specific company, keep activeFirmId locked
    if (this.currentUser.firm_id && this.currentUser.id !== 'USR-001') {
      this.activeFirmId = this.currentUser.firm_id;
      localStorage.setItem('twishhbuild_active_firm_id', this.activeFirmId);
    }

    // Top Bar Chip
    const topAvatar = document.getElementById('top-user-avatar');
    const topName = document.getElementById('top-user-name');
    const topRole = document.getElementById('top-user-role');
    if (topAvatar) topAvatar.textContent = this.currentUser.avatar || '👤';
    if (topName) topName.textContent = this.currentUser.name;
    if (topRole) {
      topRole.textContent = this.currentUser.role_code === 'master_admin' ? 'Master Admin'
        : this.currentUser.role_code === 'admin' ? 'Company Admin'
        : this.currentUser.role_code === 'engineer' ? 'Site Engineer'
        : this.currentUser.role_code === 'director_accountant' ? 'Director / Accountant'
        : this.currentUser.role_code === 'contractor' ? 'Contractor' : 'Administrator';
    }

    // Sidebar Card
    const sideAvatar = document.getElementById('sidebar-user-avatar');
    const sideName = document.getElementById('sidebar-user-name');
    const sideRole = document.getElementById('sidebar-user-role');
    if (sideAvatar) sideAvatar.textContent = this.currentUser.avatar || '👤';
    if (sideName) sideName.textContent = this.currentUser.name;
    if (sideRole) {
      sideRole.textContent = this.currentUser.role_code === 'master_admin' ? 'Master Admin'
        : this.currentUser.role_code === 'admin' ? 'Company Admin'
        : this.currentUser.role_code === 'engineer' ? 'Site Engineer'
        : this.currentUser.role_code === 'director_accountant' ? 'Director / Accountant'
        : this.currentUser.role_code === 'contractor' ? 'Contractor' : 'Administrator';
    }

    // Render Company Switcher in Header
    this.renderCompanySwitcher();
  },

  // Render Top Header Company Switcher Dropdown
  renderCompanySwitcher: async function() {
    const container = document.getElementById('company-switcher-container');
    if (!container) return;

    if (!this.currentUser) {
      container.style.display = 'none';
      return;
    }

    if (this.currentUser.role_code === 'master_admin') {
      container.style.display = 'flex';
      container.innerHTML = `
        <div style="display: flex; align-items: center; gap: 6px; background: rgba(245,158,11,0.12); border: 1px solid rgba(245,158,11,0.3); padding: 5px 12px; border-radius: 8px;">
          <span style="font-size: 13px;">⚡</span>
          <span style="font-size: 12px; font-weight: 800; color: #f59e0b;">
            Twishh Global Platform
          </span>
        </div>
      `;
      return;
    }

    if (this.currentRole !== 'admin' && this.currentRole !== 'director_accountant') {
      container.style.display = 'none';
      return;
    }

    try {
      const res = await this.api('/firms');
      const firms = res.data || [];
      if (firms.length === 0) {
        container.style.display = 'none';
        return;
      }

      container.style.display = 'flex';

      // If user is a tenant admin (assigned to a specific firm), display their company badge
      if (this.currentUser.firm_id) {
        const myFirm = firms.find(f => f.id === this.currentUser.firm_id) || { name: this.currentUser.firm_name || 'My Company' };
        container.innerHTML = `
          <div class="company-badge-chip" title="Active Company Entity">
            <span style="font-size: 13.5px;">🏢</span>
            <span class="company-badge-name">
              ${app.escapeHtml(myFirm.name)}
            </span>
          </div>
        `;
        return;
      }

      // If super admin (USR-001) or multi-company scope, render full company selector dropdown
      container.innerHTML = `
        <div class="company-badge-chip" title="Switch Company Scope">
          <span style="font-size: 13.5px;">🏢</span>
          <select id="header-company-select" class="header-company-select" onchange="app.changeActiveCompany(this.value)">
            <option value="all" ${this.activeFirmId === 'all' ? 'selected' : ''}>🌐 All Companies (${firms.length})</option>
            ${firms.map(f => `
              <option value="${f.id}" ${f.id === this.activeFirmId ? 'selected' : ''}>
                ${app.escapeHtml(f.name)} ${f.is_default ? '⭐' : ''}
              </option>
            `).join('')}
          </select>
        </div>
      `;
    } catch (e) {
      console.warn('Failed to render company switcher:', e);
    }
  },

  changeActiveCompany: function(firmId) {
    this.activeFirmId = firmId;
    localStorage.setItem('twishhbuild_active_firm_id', firmId);
    this.showToast(firmId === 'all' ? 'Viewing all developer companies' : 'Switched active company workspace', 'info');
    this.navigate(this.currentRoute, this.routeParams);
  },

  // Dark / Light Theme Controller
  initTheme: function() {
    const savedTheme = localStorage.getItem('twishhbuild_theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    this.updateThemeIcon(savedTheme);
  },

  toggleTheme: function() {
    const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('twishhbuild_theme', newTheme);
    this.updateThemeIcon(newTheme);
  },

  updateThemeIcon: function(theme) {
    const icon = document.getElementById('app-theme-icon');
    if (icon) {
      icon.textContent = theme === 'dark' ? '☀️' : '🌙';
      icon.parentElement.title = theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode';
    }
  },

  // Open My Profile & Account Settings Modal (Fully Editable by Company Admins & Users)
  showProfileModal: async function() {
    if (!this.currentUser) {
      const savedUserStr = localStorage.getItem('twishhbuild_auth_user');
      if (savedUserStr) {
        try { this.currentUser = JSON.parse(savedUserStr); } catch (e) {}
      }
    }
    if (!this.currentUser) {
      this.currentUser = {
        id: 'USR-001',
        name: 'Jigar Patel',
        email: 'admin@twishhbuild.com',
        role_code: 'admin',
        role_name: 'Administrator',
        avatar: '👨‍💼',
        firm_name: 'TwishhBuild Infra Developers',
        phone: '8805132884'
      };
    }
    
    // Fetch freshest user data from API
    let u = this.currentUser;
    try {
      const res = await this.api('/users');
      const fresh = (res.data || []).find(user => user.id === u.id || user.email === u.email);
      if (fresh) {
        u = { ...u, ...fresh };
        this.currentUser = u;
        this.updateUserSessionUI();
      }
    } catch (e) {}

    const avatars = ['👨‍💼', '👩‍💼', '👷‍♂️', '🏗️', '🧑‍💻', '🏢', '👑', '🛠️', '🦸‍♂️', '💼', '🧑‍🔧', '📐'];
    const currentAvatar = u.avatar || (u.role_code === 'engineer' ? '👷‍♂️' : u.role_code === 'contractor' ? '🏗️' : u.role_code === 'director_accountant' ? '💼' : '👨‍💼');

    const bodyHtml = `
      <div class="profile-modal-container">
        <!-- Top Profile Card Summary -->
        <div style="display: flex; align-items: center; gap: 16px; padding: 16px 20px; background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); border-radius: 12px; margin-bottom: 20px; border: 1px solid rgba(255,255,255,0.1); color: #ffffff;">
          <div id="profile-active-avatar" style="width: 56px; height: 56px; border-radius: 14px; background: rgba(255,255,255,0.1); display: flex; align-items: center; justify-content: center; font-size: 32px; border: 2px solid var(--primary); box-shadow: 0 4px 14px rgba(245,158,11,0.3); flex-shrink: 0;">
            ${currentAvatar}
          </div>
          <div style="flex: 1;">
            <div id="profile-header-name" style="font-size: 17px; font-weight: 800; color: #ffffff;">${app.escapeHtml(u.name || '')}</div>
            <div id="profile-header-email" style="font-size: 12px; color: #94a3b8; margin-top: 2px;">${app.escapeHtml(u.email || '')}</div>
            <div style="display: inline-flex; align-items: center; gap: 6px; margin-top: 6px; background: rgba(245,158,11,0.15); color: var(--primary); padding: 2px 10px; border-radius: 9999px; font-size: 11px; font-weight: 700; border: 1px solid rgba(245,158,11,0.3);">
              <span>🛡️</span> ${app.escapeHtml(u.role_name || u.role_code)}
            </div>
          </div>
          <div style="text-align: right; font-size: 11px; color: #64748b;">
            <div>Account ID: <strong style="color: #cbd5e1;">${app.escapeHtml(u.id || 'USR-001')}</strong></div>
            <div style="margin-top: 4px; color: #10b981;">● Active Session</div>
          </div>
        </div>

        <!-- Avatar Quick Picker -->
        <div style="margin-bottom: 20px;">
          <label style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: var(--text-muted); display: block; margin-bottom: 8px;">
            Choose Profile Avatar Emoji
          </label>
          <div style="display: flex; gap: 8px; flex-wrap: wrap;">
            ${avatars.map(av => `
              <button type="button" class="profile-avatar-pick-btn" onclick="app.selectProfileAvatar('${av}')" style="width: 38px; height: 38px; font-size: 20px; border-radius: 8px; border: 1px solid ${av === currentAvatar ? 'var(--primary)' : 'var(--border-color)'}; background: ${av === currentAvatar ? 'rgba(245,158,11,0.15)' : 'var(--bg-card-subtle)'}; cursor: pointer; transition: all 0.2s ease;">
                ${av}
              </button>
            `).join('')}
          </div>
          <input type="hidden" id="profile-selected-avatar" value="${currentAvatar}">
        </div>

        <!-- Section 1: Editable Account & Firm Details -->
        <div style="margin-bottom: 22px;">
          <h4 style="font-size: 13px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.6px; color: var(--text-secondary); margin-bottom: 12px;">
            <span>✏️</span> Edit Profile & Company Details
          </h4>

          <div class="form-row" style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px;">
            <div class="form-group">
              <label class="form-label" style="font-weight: 700;">Full Name *</label>
              <input type="text" class="form-control" id="profile-edit-name" value="${app.escapeHtml(u.name || '')}" required>
            </div>
            <div class="form-group">
              <label class="form-label" style="font-weight: 700;">Official Email Address *</label>
              <input type="email" class="form-control" id="profile-edit-email" value="${app.escapeHtml(u.email || '')}" required ${u.id === 'USR-001' ? 'readonly' : ''}>
            </div>
          </div>

          <div class="form-row" style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-top: 10px;">
            <div class="form-group">
              <label class="form-label" style="font-weight: 700;">Contact Phone Number</label>
              <input type="text" class="form-control" id="profile-edit-phone" value="${app.escapeHtml(u.phone || '')}" placeholder="e.g. 8805132884">
            </div>
            <div class="form-group">
              <label class="form-label" style="font-weight: 700;">Company / Firm Name</label>
              <input type="text" class="form-control" id="profile-edit-firm" value="${app.escapeHtml(u.firm_name || '')}" placeholder="e.g. Sankalp Group">
            </div>
          </div>

          <div class="form-row" style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-top: 10px;">
            <div class="form-group">
              <label class="form-label" style="font-weight: 700;">GSTIN / Tax ID</label>
              <input type="text" class="form-control mono" id="profile-edit-gst" value="${app.escapeHtml(u.gst_no || '')}" placeholder="e.g. 27AAAAA0000A1Z5">
            </div>
            <div class="form-group">
              <label class="form-label" style="font-weight: 700;">System Access Role</label>
              <input type="text" class="form-control" value="${app.escapeHtml(u.role_name || u.role_code)}" disabled style="background: var(--bg-card-subtle); color: var(--text-muted);">
            </div>
          </div>
        </div>

        <!-- Section 2: Change Password (Optional) -->
        <div style="border-top: 2px solid var(--border-color); padding-top: 18px;">
          <h4 style="font-size: 13px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.6px; color: var(--text-secondary); margin-bottom: 12px;">
            <span>🔐</span> Change Account Password (Optional)
          </h4>

          <div class="form-row" style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px;">
            <div class="form-group">
              <label class="form-label" style="font-weight: 700;">New Password</label>
              <input type="password" id="profile-edit-password" class="form-control" placeholder="Leave blank to keep unchanged" autocomplete="new-password">
            </div>
            <div class="form-group">
              <label class="form-label" style="font-weight: 700;">Confirm New Password</label>
              <input type="password" id="profile-edit-confirm-password" class="form-control" placeholder="Repeat new password" autocomplete="new-password">
            </div>
          </div>

          <div style="margin-top: 12px; padding: 10px 14px; background: rgba(56,189,248,0.08); border: 1px solid rgba(56,189,248,0.25); border-radius: 8px; font-size: 12px; color: var(--text-secondary);">
            <strong>💡 Quick Tip:</strong> Click <strong>"Save Profile Changes"</strong> below to immediately update your contact info, company details, avatar, and password.
          </div>
        </div>
      </div>
    `;

    this.openModal(
      '👤 My Profile & Account Settings',
      bodyHtml,
      'Save Profile Changes',
      () => app.saveProfileSettings(u.id),
      'modal-lg'
    );
  },

  selectProfileAvatar: function(avatar) {
    const avatarInput = document.getElementById('profile-selected-avatar');
    if (avatarInput) avatarInput.value = avatar;

    const activeDisplay = document.getElementById('profile-active-avatar');
    if (activeDisplay) activeDisplay.textContent = avatar;

    const btns = document.querySelectorAll('.profile-avatar-pick-btn');
    btns.forEach(btn => {
      if (btn.textContent.trim() === avatar) {
        btn.style.borderColor = 'var(--primary)';
        btn.style.background = 'rgba(245,158,11,0.15)';
      } else {
        btn.style.borderColor = 'var(--border-color)';
        btn.style.background = 'var(--bg-card-subtle)';
      }
    });
  },

  saveProfileSettings: async function(userId) {
    const name = document.getElementById('profile-edit-name')?.value.trim();
    const email = document.getElementById('profile-edit-email')?.value.trim();
    const phone = document.getElementById('profile-edit-phone')?.value.trim();
    const firm_name = document.getElementById('profile-edit-firm')?.value.trim();
    const gst_no = document.getElementById('profile-edit-gst')?.value.trim();
    const avatar = document.getElementById('profile-selected-avatar')?.value || this.currentUser?.avatar;

    const password = document.getElementById('profile-edit-password')?.value.trim();
    const confirmPassword = document.getElementById('profile-edit-confirm-password')?.value.trim();

    if (!name || !email) {
      this.showToast('Please provide your name and email', 'warning');
      return;
    }

    if (password) {
      if (password.length < 6) {
        this.showToast('Password must be at least 6 characters long', 'warning');
        return;
      }
      if (password !== confirmPassword) {
        this.showToast('Passwords do not match. Please re-enter.', 'danger');
        return;
      }
    }

    const payload = {
      name,
      email,
      phone,
      firm_name,
      gst_no,
      avatar,
      operator_id: userId,
      operator_name: name
    };
    if (password) payload.password = password;

    const res = await this.api(`/users/${userId}`, 'PUT', payload);
    if (res.success) {
      // Update app.currentUser session
      this.currentUser = {
        ...this.currentUser,
        name,
        email,
        phone,
        firm_name,
        gst_no,
        avatar
      };
      localStorage.setItem('twishhbuild_auth_user', JSON.stringify(this.currentUser));
      this.updateUserSessionUI();
      this.renderCompanySwitcher();

      this.closeModal();
      this.showToast('Profile & company details updated successfully!', 'success');

      // If viewing company-team or dashboard, refresh view
      if (this.currentRoute === 'company-team' || this.currentRoute === 'firms' || this.currentRoute === 'users') {
        if (typeof adminView !== 'undefined' && adminView.renderCompanyTeam) {
          adminView.renderCompanyTeam();
        }
      }
    } else {
      this.showToast(res.message || 'Failed to update profile details', 'danger');
    }
  },

  // Switch Role helper (used for testing or switching accounts)
  switchRole: async function(roleCode, triggerNavigate = true) {
    await this.selectLoginPersona(roleCode);
    const email = document.getElementById('login-email')?.value;
    if (email) {
      const res = await this.api('/auth/login', 'POST', { email, password: 'password123' });
      if (res.success && res.user) {
        this.currentUser = res.user;
        this.currentRole = res.user.role_code;
        localStorage.setItem('twishhbuild_auth_user', JSON.stringify(res.user));
        this.hideLoginScreen();
        this.updateUserSessionUI();
        await this.renderSidebarMenu();
        if (triggerNavigate) this.navigate('dashboard');
      }
    }
  },

  // Render Role-Tailored Sidebar Navigation
  renderSidebarMenu: async function() {
    const menuEl = document.getElementById('sidebar-menu');
    menuEl.innerHTML = '';

    // Fetch counts for badges
    let pendingVerificationCount = 0;
    let pendingApprovalCount = 0;

    try {
      if (this.currentRole === 'engineer' || this.currentRole === 'admin') {
        const msRes = await this.api('/measurements?status=Submitted&versionType=Contractor');
        if (msRes.success) pendingVerificationCount = msRes.data.length;
      }
      if (this.currentRole === 'director_accountant' || this.currentRole === 'admin') {
        const appRes = await this.api('/approvals/pending');
        if (appRes.success) pendingApprovalCount = appRes.data.length;
      }
    } catch (e) {
      console.warn('Could not fetch badge counts:', e);
    }

    let menuItems = [];

    if (this.currentRole === 'master_admin') {
      menuItems = [
        { section: 'Platform Overview' },
        { id: 'master-analytics', icon: '📊', label: 'Platform Analytics' },
        { section: 'Tenant Management' },
        { id: 'master-companies', icon: '🏢', label: 'Tenant Workspaces' },
        { id: 'master-admins', icon: '👑', label: 'Company Admins & Passwords' },
        { id: 'master-users', icon: '👥', label: 'Global Users Directory' },
        { section: 'Platform Security' },
        { id: 'audit-trail', icon: '🛡️', label: 'Cross-Tenant Audit Logs' }
      ];
    } else if (this.currentRole === 'admin') {
      menuItems = [
        { section: 'Company Overview' },
        { id: 'dashboard', icon: '📊', label: 'Company Dashboard' },
        { section: 'Project Management' },
        { id: 'projects', icon: '🏗️', label: 'Projects' },
        { id: 'work-orders', icon: '📋', label: 'Work Orders' },
        { id: 'work-stages', icon: '🚀', label: 'Work Stages & % Tracker' },
        { section: 'Operations & Billing' },
        { id: 'measurements', icon: '📐', label: 'Measurement Book (MB)' },
        { id: 'running-bills', icon: '📑', label: 'Running Bills (RA Bills)' },
        { id: 'payments', icon: '💳', label: 'Payment Ledger' },
        { section: 'Company & Team' },
        { id: 'company-team', icon: '🏢', label: 'Company Profile & Team' },
        { id: 'audit-trail', icon: '🛡️', label: 'Company Audit Trail' }
      ];
    } else if (this.currentRole === 'engineer') {
      menuItems = [
        { section: 'Field Operations' },
        { id: 'dashboard', icon: '📊', label: 'Engineer Dashboard' },
        { id: 'assigned-projects', icon: '🏢', label: 'Assigned Projects' },
        { id: 'work-orders', icon: '📋', label: 'Work Orders' },
        { id: 'work-stages', icon: '🚀', label: 'Work Stage % Verification' },
        { section: 'MB Book Verifications' },
        { id: 'pending-reviews', icon: '🔍', label: 'Contractor Submissions', badge: pendingVerificationCount, badgeType: 'amber' },
        { id: 'verification-history', icon: '📐', label: 'Verification MB History' },
        { section: 'Reports' },
        { id: 'audit-trail', icon: '🛡️', label: 'Audit Trail' }
      ];
    } else if (this.currentRole === 'director_accountant') {
      menuItems = [
        { section: 'Executive & Finance' },
        { id: 'dashboard', icon: '📊', label: 'Director Dashboard' },
        { id: 'quotations', icon: '📋', label: 'Quotation Approvals & Work Orders' },
        { id: 'pending-approvals', icon: '⚖️', label: 'Pending Approvals Hub', badge: pendingApprovalCount, badgeType: 'danger' },
        { id: 'work-stages', icon: '🚀', label: 'Work Stage % Overview' },
        { id: 'difference-reports', icon: '📑', label: 'Comparison & Variances' },
        { section: 'Billing & Payments' },
        { id: 'running-bills', icon: '🧾', label: 'Running Bills (RA Bills)' },
        { id: 'dlp-warranties', icon: '🛡️', label: 'DLP Warranties & 2nd Stage' },
        { id: 'payments', icon: '💸', label: 'Release Payments & Vouchers' },
        { section: 'Audit' },
        { id: 'audit-trail', icon: '🛡️', label: 'System Audit Trail' }
      ];
    } else if (this.currentRole === 'contractor') {
      menuItems = [
        { section: 'Contractor Workspace' },
        { id: 'dashboard', icon: '📊', label: 'Contractor Dashboard' },
        { id: 'my-work-orders', icon: '📋', label: 'My Assigned Work Orders' },
        { id: 'work-stages', icon: '🚀', label: 'Work Stage Progress (% Claim)' },
        { section: 'Measurement Book' },
        { id: 'submit-measurement', icon: '📐', label: 'Submit New Measurement' },
        { id: 'my-measurements', icon: '📑', label: 'My MB Submissions' },
        { section: 'Billing & Ledger' },
        { id: 'running-bills', icon: '🧾', label: 'Running Bills Status' },
        { id: 'payments', icon: '💳', label: 'Payment Receipts' }
      ];
    }

    menuItems.forEach(item => {
      if (item.section) {
        const titleEl = document.createElement('li');
        titleEl.className = 'sidebar-section-title';
        titleEl.innerText = item.section;
        menuEl.appendChild(titleEl);
        return;
      }

      const li = document.createElement('li');
      li.className = 'sidebar-item';

      const btn = document.createElement('button');
      btn.className = `sidebar-link ${this.currentRoute === item.id ? 'active' : ''}`;
      btn.id = `nav-${item.id}`;
      btn.setAttribute('data-title', item.label);
      btn.setAttribute('title', item.label);
      btn.onclick = () => this.navigate(item.id);

      btn.innerHTML = `
        <span class="sidebar-link-content">
          <span class="icon">${item.icon}</span>
          <span class="sidebar-link-text">${item.label}</span>
        </span>
        ${item.badge && item.badge > 0 ? `<span class="badge-count ${item.badgeType || 'amber'}">${item.badge}</span>` : ''}
      `;

      li.appendChild(btn);
      menuEl.appendChild(li);
    });
  },

  // Sidebar Collapsible Toggle (Hamburger)
  toggleSidebar: function() {
    const sidebar = document.querySelector('.sidebar');
    if (!sidebar) return;
    sidebar.classList.toggle('collapsed');
    const isCollapsed = sidebar.classList.contains('collapsed');
    localStorage.setItem('twishhbuild_sidebar_collapsed', isCollapsed ? 'true' : 'false');
  },

  // Initialize Sidebar State from Local Storage
  initSidebarState: function() {
    const isCollapsed = localStorage.getItem('twishhbuild_sidebar_collapsed') === 'true';
    const sidebar = document.querySelector('.sidebar');
    if (sidebar) {
      sidebar.classList.toggle('collapsed', isCollapsed);
    }
  },

  // Router Dispatcher
  navigate: function(route, params = {}, updateHash = true) {
    this.currentRoute = route;
    this.routeParams = params;

    // Persist active view and parameters so browser refresh stays on this exact tab
    localStorage.setItem('twishhbuild_active_view', route);
    if (params && Object.keys(params).length > 0) {
      localStorage.setItem('twishhbuild_active_params', JSON.stringify(params));
    } else {
      localStorage.removeItem('twishhbuild_active_params');
    }

    if (updateHash) {
      const targetHash = `#${route}`;
      if (window.location.hash !== targetHash) {
        window.location.hash = targetHash;
      }
    }

    // Update active nav button
    document.querySelectorAll('.sidebar-link').forEach(btn => btn.classList.remove('active'));
    const activeNav = document.getElementById(`nav-${route}`);
    if (activeNav) activeNav.classList.add('active');

    const contentEl = document.getElementById('app-content');
    const pageTitleEl = document.getElementById('page-title');
    const pageSubtitleEl = document.getElementById('page-subtitle');
    const headerActionsEl = document.getElementById('header-actions');
    headerActionsEl.innerHTML = '';

    // Route views by role & action
    if (route === 'dashboard') {
      if (this.currentRole === 'master_admin') MasterView.renderAnalytics();
      else if (this.currentRole === 'admin') adminView.renderDashboard();
      else if (this.currentRole === 'engineer') engineerView.renderDashboard();
      else if (this.currentRole === 'director_accountant') directorView.renderDashboard();
      else if (this.currentRole === 'contractor') contractorView.renderDashboard();
    }
    // Master Admin Super Console Routes
    else if (route === 'master-analytics') {
      MasterView.renderAnalytics();
    }
    else if (route === 'master-companies') {
      MasterView.renderCompanies();
    }
    else if (route === 'master-admins') {
      MasterView.renderAdmins();
    }
    else if (route === 'master-users') {
      MasterView.renderUsers();
    }
    // Company Admin & Common Views
    else if (route === 'company-team' || route === 'firms' || route === 'users') {
      adminView.renderCompanyTeam(params);
    }
    else if (route === 'projects' || route === 'assigned-projects') {
      adminView.renderProjects();
    }
    else if (route === 'work-orders' || route === 'my-work-orders' || route === 'quotations') {
      adminView.renderWorkOrders();
    }
    else if (route === 'work-stages') {
      stagesView.renderStagesScreen(params.workOrderId || null);
    }
    // Measurement & Verification Views
    else if (route === 'measurements' || route === 'my-measurements' || route === 'verification-history') {
      contractorView.renderMeasurementsList();
    }
    else if (route === 'submit-measurement') {
      contractorView.showSubmitMeasurementModal();
    }
    else if (route === 'pending-reviews') {
      engineerView.renderPendingSubmissions();
    }
    // Approvals & Comparisons (Director / Accountant)
    else if (route === 'pending-approvals') {
      directorView.renderPendingApprovals();
    }
    else if (route === 'difference-reports' || route === 'compare') {
      directorView.renderComparisonScreen(params.measurementId || 'MS-005');
    }
    // Bills & Payments
    else if (route === 'running-bills') {
      directorView.renderRunningBills();
    }
    else if (route === 'dlp-warranties') {
      directorView.renderDlpWarranties();
    }
    else if (route === 'payments') {
      directorView.renderPayments();
    }
    // Audit Trail
    else if (route === 'audit-trail') {
      auditView.renderAuditTrail();
    }
    else {
      contentEl.innerHTML = `<div class="card"><div class="card-body"><h3>View not found: ${route}</h3></div></div>`;
    }
  },

  // REST API Client helper
  api: async function(endpoint, method = 'GET', data = null) {
    try {
      const options = {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer demo-token-${this.currentUser ? this.currentUser.id : 'anon'}`
        }
      };
      if (data && (method === 'POST' || method === 'PUT')) {
        options.body = JSON.stringify(data);
      }
      const response = await fetch(`/api${endpoint}`, options);
      return await response.json();
    } catch (err) {
      console.error(`API Error on ${endpoint}:`, err);
      this.showToast(`Network or API Error: ${err.message}`, 'danger');
      return { success: false, message: err.message };
    }
  },

  // UI Utilities: Currency Formatter (₹ INR Indian numbering format with Lakhs/Crores)
  formatCurrency: function(num) {
    if (num === null || num === undefined || isNaN(num)) return '₹0';
    const val = Math.round(Number(num));
    return '₹' + val.toLocaleString('en-IN');
  },

  // Date Formatter (DD-MM-YYYY)
  formatDate: function(dateStr) {
    if (!dateStr) return '-';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      const day = String(d.getDate()).padStart(2, '0');
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const year = d.getFullYear();
      return `${day}-${month}-${year}`;
    } catch (e) {
      return dateStr;
    }
  },

  // HTML Sanitizer
  escapeHtml: function(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },

  // Modal Controllers
  openModal: function(title, bodyHtml, submitText = 'Submit', submitCallback = null, sizeClass = '') {
    const modalEl = document.getElementById('main-modal');
    const dialogBox = document.getElementById('modal-dialog-box');
    const titleEl = document.getElementById('modal-title');
    const bodyEl = document.getElementById('modal-body');
    const submitBtn = document.getElementById('modal-submit-btn');

    dialogBox.className = `modal-dialog ${sizeClass}`;
    titleEl.textContent = title;
    bodyEl.innerHTML = bodyHtml;

    if (submitText) {
      submitBtn.style.display = 'inline-flex';
      submitBtn.textContent = submitText;
      submitBtn.onclick = submitCallback;
    } else {
      submitBtn.style.display = 'none';
    }

    modalEl.classList.add('active');
  },

  closeModal: function() {
    document.getElementById('main-modal').classList.remove('active');
  },

  // Print Modal
  openPrintModal: function(title, printHtml) {
    document.getElementById('print-modal-title').textContent = title;
    document.getElementById('print-modal-body').innerHTML = printHtml;
    document.getElementById('print-modal').classList.add('active');
  },

  closePrintModal: function() {
    document.getElementById('print-modal').classList.remove('active');
  },

  // Image Lightbox
  openImageModal: function(imageUrl, caption) {
    document.getElementById('image-modal-img').src = imageUrl;
    document.getElementById('image-modal-caption').textContent = caption || 'Site Inspection Photo';
    document.getElementById('image-modal').classList.add('active');
  },

  closeImageModal: function() {
    document.getElementById('image-modal').classList.remove('active');
  },

  // Toast Alerts
  showToast: function(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    let icon = 'ℹ️';
    if (type === 'success') icon = '✅';
    if (type === 'danger') icon = '⚠️';

    toast.innerHTML = `<span>${icon}</span> <span>${message}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(20px)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 4000);
  },

  // Reset Demo Data
  resetDemoData: async function() {
    if (!confirm('Are you sure you want to reset all database entries back to the clean demonstration seed state?')) {
      return;
    }
    const res = await this.api('/system/reset', 'POST');
    if (res.success) {
      this.showToast('Database reset successfully!', 'success');
      await this.switchRole(this.currentRole);
    } else {
      this.showToast(res.message || 'Failed to reset database', 'danger');
    }
  },

  // Logout / Sign Out
  logout: function() {
    localStorage.removeItem('twishhbuild_auth_user');
    localStorage.removeItem('twishhbuild_token');
    localStorage.removeItem('twishhbuild_active_view');
    localStorage.removeItem('twishhbuild_active_params');
    this.currentUser = null;
    this.currentRole = 'admin';
    try {
      history.pushState(null, '', '/app');
    } catch (e) {
      window.location.hash = '';
    }
    this.showLoginScreen();
    this.showToast('You have been signed out successfully.', 'info');
  }
};
