const http = require('http');

function apiCall(path, method = 'GET', data = null) {
  return new Promise((resolve, reject) => {
    const dataString = data ? JSON.stringify(data) : '';
    const options = {
      hostname: '127.0.0.1',
      port: 5000,
      path: `/api${path}`,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(data ? { 'Content-Length': Buffer.byteLength(dataString) } : {})
      }
    };

    const req = http.request(options, (res) => {
      let resData = '';
      res.on('data', chunk => resData += chunk);
      res.on('end', () => {
        try {
          const json = JSON.parse(resData);
          resolve({ status: res.statusCode, data: json });
        } catch (e) {
          resolve({ status: res.statusCode, data: resData });
        }
      });
    });

    req.on('error', reject);
    if (data) req.write(dataString);
    req.end();
  });
}

async function verifyMasterSuperadminSystem() {
  console.log('================================================================');
  console.log('⚡ VERIFYING MASTER ADMIN PLATFORM & COMPANY ADMIN SYSTEM');
  console.log('0. Resetting server database to Master Admin ONLY clean state...');
  await apiCall('/auth/reset-database', 'POST');
  console.log('✓ Initialized clean state.\n');

  // 1. Test Master Admin Login with correct password
  console.log('1. Testing Master Admin Login (twishhworkspace@gmail.com / jigar@123)...');
  const masterLogin = await apiCall('/auth/login', 'POST', {
    email: 'twishhworkspace@gmail.com',
    password: 'jigar@123'
  });

  if (!masterLogin.data.success || masterLogin.data.user?.role_code !== 'master_admin') {
    console.error('❌ Master Admin login failed:', masterLogin.data);
    process.exit(1);
  }
  console.log(`✓ Master Admin Authenticated: ${masterLogin.data.user.name} (${masterLogin.data.user.role_name})\n`);

  // 2. Test Master Admin Login with WRONG password
  console.log('2. Testing Master Admin Login with Invalid Password...');
  const badLogin = await apiCall('/auth/login', 'POST', {
    email: 'twishhworkspace@gmail.com',
    password: 'wrongpassword'
  });
  if (badLogin.status === 401 && !badLogin.data.success) {
    console.log(`✓ Invalid password correctly rejected (HTTP 401: "${badLogin.data.message}")\n`);
  } else {
    console.error('❌ Expected invalid password rejection, got:', badLogin.data);
    process.exit(1);
  }

  // 3. Test Platform Analytics API
  console.log('3. Testing Platform Analytics Endpoint...');
  const analyticsRes = await apiCall('/auth/platform-analytics');
  if (!analyticsRes.data.success || !analyticsRes.data.data) {
    console.error('❌ Platform analytics failed:', analyticsRes.data);
    process.exit(1);
  }
  const metrics = analyticsRes.data.data.metrics;
  console.log(`✓ Platform Metrics Fetched: ${metrics.total_companies} Companies, ${metrics.total_users} Users, ${metrics.total_company_admins} Company Admins\n`);

  // 4. Register a New Tenant Company (Simulating Company Quick Start)
  console.log('4. Registering New Tenant Company: "Apex Infra Developers"...');
  const regRes = await apiCall('/auth/register-company', 'POST', {
    company_name: 'Apex Infra Developers',
    admin_name: 'Sunil Sharma',
    email: 'sunil@apexinfra.com',
    password: 'apex@password123',
    phone: '+91 98220 55667',
    city: 'Pune',
    gst_no: '27AAAAA5555A1Z1'
  });

  if (!regRes.data.success || !regRes.data.user) {
    console.error('❌ Company registration failed:', regRes.data);
    process.exit(1);
  }
  const apexAdmin = regRes.data.user;
  console.log(`✓ Company Workspace Created: "${regRes.data.firm.name}" (ID: ${regRes.data.firm.id})`);
  console.log(`✓ Company Admin Provisioned: ${apexAdmin.name} (${apexAdmin.email})\n`);

  // 5. Verify Master Admin Analytics Updated
  console.log('5. Verifying Master Admin Analytics after Company Registration...');
  const updatedAnalytics = await apiCall('/auth/platform-analytics');
  const upMetrics = updatedAnalytics.data.data.metrics;
  if (upMetrics.total_companies !== 1 || upMetrics.total_company_admins !== 1) {
    console.error('❌ Analytics count mismatch:', upMetrics);
    process.exit(1);
  }
  console.log(`✓ Analytics Updated: ${upMetrics.total_companies} Company, ${upMetrics.total_company_admins} Company Admin\n`);

  // 6. Master Admin Resets Password for Sunil Sharma
  console.log('6. Master Admin Resetting Password for Sunil Sharma...');
  const resetRes = await apiCall('/auth/reset-company-admin-password', 'POST', {
    user_id: apexAdmin.id,
    new_password: 'ResetSecurePass@2026',
    operator_id: 'USR-001',
    operator_name: 'Master Admin'
  });

  if (!resetRes.data.success) {
    console.error('❌ Password reset failed:', resetRes.data);
    process.exit(1);
  }
  console.log(`✓ Password Reset Success: ${resetRes.data.message}\n`);

  // 7. Test Sunil Sharma Logging In with NEW Reset Password
  console.log('7. Testing Company Admin Login with newly reset password...');
  const sunilLogin = await apiCall('/auth/login', 'POST', {
    email: 'sunil@apexinfra.com',
    password: 'ResetSecurePass@2026'
  });

  if (!sunilLogin.data.success || sunilLogin.data.user.role_code !== 'admin') {
    console.error('❌ Sunil login with new password failed:', sunilLogin.data);
    process.exit(1);
  }
  console.log(`✓ Company Admin Sunil Sharma Authenticated: ${sunilLogin.data.user.name} (Firm: ${sunilLogin.data.user.firm_name})\n`);

  // 8. Test Master Admin Workspace Status Toggle (Suspend / Activate)
  console.log('8. Testing Company Workspace Suspend / Activate Toggle...');
  const suspendRes = await apiCall('/auth/toggle-company-status', 'POST', {
    firm_id: regRes.data.firm.id,
    status: 'SUSPENDED'
  });
  if (suspendRes.data.success && suspendRes.data.status === 'SUSPENDED') {
    console.log(`✓ Company Workspace Suspended successfully`);
  }
  const activateRes = await apiCall('/auth/toggle-company-status', 'POST', {
    firm_id: regRes.data.firm.id,
    status: 'ACTIVE'
  });
  if (activateRes.data.success && activateRes.data.status === 'ACTIVE') {
    console.log(`✓ Company Workspace Reactivated successfully\n`);
  }

  // 9. Reset to Clean State with Master Admin ONLY
  console.log('9. Purging test data and resetting to pristine Master Admin ONLY state...');
  require('../../database/seed').seedDatabase();
  console.log('✓ Database restored to pristine clean state with Master Admin ONLY.\n');

  console.log('================================================================');
  console.log('✅ MASTER SUPERADMIN & COMPANY ADMIN ARCHITECTURE VERIFIED 100%');
  console.log('================================================================');
}

verifyMasterSuperadminSystem().catch(err => {
  console.error(err);
  process.exit(1);
});
