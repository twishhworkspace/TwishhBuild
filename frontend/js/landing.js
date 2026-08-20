/**
 * TwishhBuild - Landing Page Interactive Controller
 */

const landing = {
  activePersona: 'contractor',

  personaData: {
    contractor: {
      title: '🏗️ Contractor & Vendor Portal',
      desc: 'Seamlessly submit raw quotations, update milestone % claims, and enter physical hardcopy bills with itemized L×B×H dimensions.',
      features: [
        'Raw Quotation Submission with dynamic itemized rates & scope',
        'Milestone % Execution Slider to trigger engineer verification',
        'Physical Hardcopy Bill entry (Bill No, Date & Amount Claimed)',
        'Itemized Measurement Book (L × B × H) breakdown calculations',
        'Real-Time Running Bill Status & Payment Voucher Receipts'
      ],
      previewTitle: 'Contractor Bill Claim & MB Form',
      previewBadge: 'Contractor View',
      previewHtml: `
        <div style="font-size: 12px; color: var(--text-main);">
          <div style="display: flex; justify-content: space-between; border-bottom: 1px solid var(--border-subtle); padding-bottom: 8px; margin-bottom: 12px;">
            <span style="font-weight: 700; color: #f59e0b;">BALAJI ENTERPRISES</span>
            <span style="color: var(--text-muted);">Bill Ref: BE/2026/RA-01</span>
          </div>
          <div style="background: var(--bg-card-subtle); border: 1px solid var(--border-subtle); border-radius: 8px; padding: 10px; margin-bottom: 10px;">
            <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
              <span style="color: var(--text-muted);">Stage 1 Execution:</span>
              <span style="color: #10b981; font-weight: 700;">100% Claimed</span>
            </div>
            <div style="height: 6px; background: rgba(100, 116, 139, 0.2); border-radius: 3px; overflow: hidden;">
              <div style="width: 100%; height: 100%; background: #10b981;"></div>
            </div>
          </div>
          <div style="background: var(--bg-card-subtle); border: 1px solid var(--border-subtle); border-radius: 6px; padding: 10px; font-family: var(--font-mono); font-size: 11px;">
            <div style="color: var(--text-main);">Item: Surface Chipping & Chemical Primer</div>
            <div style="color: var(--primary); margin-top: 2px;">Dims: 20.00 × 5.00 × 1.00 = 100.00 sqm</div>
            <div style="color: #f59e0b; margin-top: 2px; font-weight: 700;">Claimed Basic: ₹9,00,000</div>
          </div>
        </div>
      `,
      launchRole: 'contractor'
    },
    engineer: {
      title: '👷‍♂️ Site Engineer Inspection Hub',
      desc: 'Perform unbiased physical on-site measurement verifications and quality checks. Commercial rates and amounts are strictly hidden to ensure zero financial distortion.',
      features: [
        'Physical Laser Measurement verification (V2 Inspection)',
        'Rates and commercial amounts concealed for zero bias',
        'Independent dimensional variance calculation against claims',
        'High-resolution Site Inspection photo & geotag uploads',
        'Stage % on-site milestone sign-off and quality remarks'
      ],
      previewTitle: 'Laser Measurement Verification (V2)',
      previewBadge: 'Rates Concealed',
      previewHtml: `
        <div style="font-size: 12px; color: var(--text-main);">
          <div style="display: flex; justify-content: space-between; border-bottom: 1px solid var(--border-subtle); padding-bottom: 8px; margin-bottom: 12px;">
            <span style="font-weight: 700; color: var(--primary);">Er. Rajesh Verma (Lead)</span>
            <span style="color: #10b981; background: rgba(16,185,129,0.15); padding: 2px 6px; border-radius: 4px; font-weight: 700;">Site Verified</span>
          </div>
          <div style="background: var(--bg-card-subtle); border: 1px solid var(--border-subtle); border-radius: 8px; padding: 10px; margin-bottom: 10px;">
            <div style="display: flex; justify-content: space-between;">
              <span style="color: var(--text-muted);">Contractor Claimed Qty:</span>
              <span style="font-weight: 700; color: var(--text-main);">100.00 sqm</span>
            </div>
            <div style="display: flex; justify-content: space-between; margin-top: 4px;">
              <span style="color: var(--text-muted);">Laser Verified Qty:</span>
              <span style="font-weight: 700; color: #10b981;">102.56 sqm</span>
            </div>
            <div style="display: flex; justify-content: space-between; margin-top: 4px; color: #f59e0b; font-weight: 600;">
              <span>Variance Check:</span>
              <span>+2.56 sqm (+2.56%)</span>
            </div>
          </div>
          <div style="padding: 6px 10px; background: rgba(56,189,248,0.1); border: 1px solid rgba(56,189,248,0.25); border-radius: 6px; font-size: 11px; color: var(--primary); font-weight: 600;">
            🔒 Financial Rates & Calculations Hidden from Site Field View
          </div>
        </div>
      `,
      launchRole: 'engineer'
    },
    director: {
      title: '💼 Director & Finance Approval Hub',
      desc: 'Executive decision-making matrix. Review contractor vs engineer variance, enforce TDS & retention, deduct developer-supplied cement/steel, recover advances, and issue payment vouchers.',
      features: [
        'Side-by-side Contractor vs Engineer difference sheets',
        'Automatic 1% Statutory TDS deduction calculation',
        'Interim 5% Retention accumulation & 2-Stage DLP releases',
        'Developer-Supplied Material Deductions (Cement/Diesel/Steel)',
        'Mobilization Advance Recovery & 1-Click Cheque/RTGS vouchers'
      ],
      previewTitle: 'Financial Variance & Net Payable Decision',
      previewBadge: 'Executive Authority',
      previewHtml: `
        <div style="font-size: 12px; color: var(--text-main);">
          <div style="background: var(--bg-card-subtle); border: 1px solid var(--border-medium); border-radius: 8px; padding: 12px; margin-bottom: 10px;">
            <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
              <span style="color: var(--text-muted);">Approved Basic:</span>
              <span style="font-weight: 700; color: var(--text-main);">₹9,23,040</span>
            </div>
            <div style="display: flex; justify-content: space-between; margin-bottom: 4px; color: #f87171;">
              <span>TDS (1%) Deduction:</span>
              <span>-₹9,230</span>
            </div>
            <div style="display: flex; justify-content: space-between; margin-bottom: 4px; color: #f59e0b;">
              <span>Retention (5% Held):</span>
              <span>-₹46,152</span>
            </div>
            <div style="display: flex; justify-content: space-between; margin-bottom: 4px; color: #dc2626;">
              <span>Cement / Material Deduction:</span>
              <span>-₹15,000</span>
            </div>
            <div style="border-top: 1px solid var(--border-subtle); margin-top: 6px; padding-top: 6px; display: flex; justify-content: space-between; font-weight: 800; font-size: 14px; color: #10b981;">
              <span>Net Cheque Disbursable:</span>
              <span>₹8,52,658</span>
            </div>
          </div>
        </div>
      `,
      launchRole: 'director_accountant'
    },
    admin: {
      title: '👨‍💼 Master System Administration',
      desc: 'Complete control of construction sites, quotation reviews, contract baseline amendments (e.g. 100,000 to 105,000 sqft), team user management, and immutable SHA-256 audit logging.',
      features: [
        'Contract Quotation Review, Editing & Work Order conversion',
        'Baseline Quantity Amendments with instant ledger updates',
        'Multi-Role User Management with primary admin deletion guards',
        'Project Creation with client, developer & location mapping',
        'Immutable Tamper-Proof Audit Trail logging all actions'
      ],
      previewTitle: 'Baseline Amendment & System Control',
      previewBadge: 'Master Admin',
      previewHtml: `
        <div style="font-size: 12px; color: var(--text-main);">
          <div style="background: var(--bg-card-subtle); border: 1px solid var(--border-subtle); border-radius: 8px; padding: 12px; margin-bottom: 10px;">
            <div style="font-weight: 700; color: #f59e0b; margin-bottom: 6px;">Active Contract Amendment:</div>
            <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
              <span style="color: var(--text-muted);">Original Baseline:</span>
              <span style="text-decoration: line-through; color: var(--text-muted);">1,00,000 sqft (₹2.50 Cr)</span>
            </div>
            <div style="display: flex; justify-content: space-between; color: #10b981; font-weight: 700;">
              <span>Revised Baseline:</span>
              <span>1,05,000 sqft (₹2.62 Cr)</span>
            </div>
            <div style="margin-top: 8px; font-size: 11px; color: var(--primary); font-weight: 600;">
              ✓ Cumulative Ledger automatically synchronized with revised variation.
            </div>
          </div>
        </div>
      `,
      launchRole: 'admin'
    }
  },

  setPersona: function(role) {
    this.activePersona = role;
    const data = this.personaData[role];
    if (!data) return;

    // Update buttons
    document.querySelectorAll('.lp-persona-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.role === role);
    });

    // Update Content
    const infoContainer = document.getElementById('persona-info-container');
    const previewContainer = document.getElementById('persona-preview-container');

    if (infoContainer && previewContainer) {
      infoContainer.innerHTML = `
        <h3>${data.title}</h3>
        <p>${data.desc}</p>
        <ul class="lp-persona-features">
          ${data.features.map(f => `<li><span class="check">✓</span> <span>${f}</span></li>`).join('')}
        </ul>
        <a href="/app?role=${data.launchRole}" class="lp-btn lp-btn-primary lp-btn-lg">
          <span>🚀</span> Launch ${data.title.split(' ')[1]} Portal
        </a>
      `;

      previewContainer.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px;">
          <span style="font-weight: 700; font-size: 13px; color: #fff;">${data.previewTitle}</span>
          <span style="font-size: 11px; background: rgba(59,130,246,0.2); color: #93c5fd; padding: 2px 8px; border-radius: 999px; border: 1px solid rgba(59,130,246,0.3); font-weight: 600;">
            ${data.previewBadge}
          </span>
        </div>
        ${data.previewHtml}
      `;
    }
  },

  // ROI Calculator
  calculateROI: function() {
    const contractInput = document.getElementById('calc-contract-size');
    const displayVal = document.getElementById('calc-contract-display');
    const savingsVal = document.getElementById('calc-savings-display');
    const recoveryVal = document.getElementById('calc-recovery-display');
    const totalVal = document.getElementById('calc-total-savings');

    if (!contractInput) return;

    const amountInLakhs = parseFloat(contractInput.value) || 200; // e.g. 200 Lakhs = 2 Crore
    displayVal.textContent = `₹${(amountInLakhs / 100).toFixed(2)} Crore (₹${amountInLakhs} Lakhs)`;

    // Calculations based on industry benchmarks:
    // 3.5% prevented unverified measurement over-claims
    const measurementSavings = Math.round(amountInLakhs * 100000 * 0.035);
    // 2.0% unrecovered materials & advance slippage prevented
    const materialRecoverySavings = Math.round(amountInLakhs * 100000 * 0.020);
    const total = measurementSavings + materialRecoverySavings;

    savingsVal.textContent = '₹' + measurementSavings.toLocaleString('en-IN');
    recoveryVal.textContent = '₹' + materialRecoverySavings.toLocaleString('en-IN');
    totalVal.textContent = '₹' + total.toLocaleString('en-IN');
  },

  // Dark & Light Mode Theme Controller
  initTheme: function() {
    const savedTheme = localStorage.getItem('twishhbuild_theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
    this.updateThemeIcon(savedTheme);
  },

  toggleTheme: function() {
    const currentTheme = document.documentElement.getAttribute('data-theme') || 'dark';
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('twishhbuild_theme', newTheme);
    this.updateThemeIcon(newTheme);
  },

  updateThemeIcon: function(theme) {
    const icon = document.getElementById('lp-theme-icon');
    if (icon) {
      icon.textContent = theme === 'dark' ? '☀️' : '🌙';
      icon.parentElement.title = theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode';
    }
  },

  // Quick Start Modal Controls & Company Provisioning
  showQuickStartModal: function() {
    const overlay = document.getElementById('lp-quickstart-overlay');
    if (overlay) {
      overlay.style.display = 'flex';
      setTimeout(() => {
        const firstInput = document.getElementById('qs-company-name');
        if (firstInput) firstInput.focus();
      }, 50);
    }
  },

  closeQuickStartModal: function() {
    const overlay = document.getElementById('lp-quickstart-overlay');
    if (overlay) overlay.style.display = 'none';
  },

  handleQuickStartSubmit: async function(e) {
    if (e) e.preventDefault();

    const company_name = document.getElementById('qs-company-name')?.value.trim();
    const admin_name = document.getElementById('qs-admin-name')?.value.trim();
    const email = document.getElementById('qs-work-email')?.value.trim();
    const password = document.getElementById('qs-password')?.value.trim();
    const termsChecked = document.getElementById('qs-terms')?.checked;
    const submitBtn = document.getElementById('qs-submit-btn');
    const statusMsg = document.getElementById('qs-status-msg');

    if (!termsChecked) {
      alert('Please accept the Terms of Service and Privacy Policy to proceed.');
      return;
    }

    if (!company_name || !admin_name || !email || !password) {
      if (statusMsg) {
        statusMsg.style.display = 'block';
        statusMsg.style.background = 'rgba(239, 68, 68, 0.15)';
        statusMsg.style.color = '#ef4444';
        statusMsg.style.border = '1px solid rgba(239, 68, 68, 0.3)';
        statusMsg.textContent = 'Please fill out all fields.';
      }
      return;
    }

    // Update button to loading state
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = `<span>⏳ Provisioning Isolated Workspace...</span>`;
    }
    if (statusMsg) {
      statusMsg.style.display = 'block';
      statusMsg.style.background = 'rgba(56, 189, 248, 0.15)';
      statusMsg.style.color = 'var(--primary)';
      statusMsg.style.border = '1px solid rgba(56, 189, 248, 0.3)';
      statusMsg.textContent = `Setting up dedicated company workspace for "${company_name}"...`;
    }

    try {
      const response = await fetch('/api/auth/register-company', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company_name,
          admin_name,
          email,
          password
        })
      });

      const data = await response.json();

      if (data.success && data.user) {
        // Save session state to localStorage
        localStorage.setItem('twishhbuild_auth_token', data.token);
        localStorage.setItem('twishhbuild_auth_user', JSON.stringify(data.user));
        localStorage.setItem('twishhbuild_active_firm_id', data.user.firm_id);

        if (statusMsg) {
          statusMsg.style.background = 'rgba(16, 185, 129, 0.15)';
          statusMsg.style.color = '#10b981';
          statusMsg.style.border = '1px solid rgba(16, 185, 129, 0.3)';
          statusMsg.textContent = `✅ Workspace created for ${company_name}! Redirecting to Admin Dashboard...`;
        }

        setTimeout(() => {
          window.location.href = '/app';
        }, 800);
      } else {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = `<span>Launch Platform</span> <span>→</span>`;
        }
        if (statusMsg) {
          statusMsg.style.background = 'rgba(239, 68, 68, 0.15)';
          statusMsg.style.color = '#ef4444';
          statusMsg.style.border = '1px solid rgba(239, 68, 68, 0.3)';
          statusMsg.textContent = data.message || 'Failed to provision company workspace.';
        }
      }
    } catch (err) {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = `<span>Launch Platform</span> <span>→</span>`;
      }
      if (statusMsg) {
        statusMsg.style.background = 'rgba(239, 68, 68, 0.15)';
        statusMsg.style.color = '#ef4444';
        statusMsg.style.border = '1px solid rgba(239, 68, 68, 0.3)';
        statusMsg.textContent = 'Server connection error. Please try again.';
      }
    }
  }
};

document.addEventListener('DOMContentLoaded', () => {
  landing.initTheme();
  landing.setPersona('contractor');
  landing.calculateROI();

  if (window.location.search.includes('quickstart')) {
    setTimeout(() => {
      landing.showQuickStartModal();
    }, 200);
  }
});
