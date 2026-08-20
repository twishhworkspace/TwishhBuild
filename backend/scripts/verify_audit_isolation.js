const http = require('http');

function api(path) {
  return new Promise((resolve, reject) => {
    http.get(`http://127.0.0.1:5000${path}`, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch(e) {
          resolve({ raw: data });
        }
      });
    }).on('error', reject);
  });
}

async function testAuditIsolation() {
  console.log('Testing Audit Trail Isolation between Master Admin and Tenant Users...');
  
  // 1. Fetch as Master Admin
  const masterRes = await api('/api/audit-logs?viewerRole=master_admin');
  console.log(`Master Admin view received ${masterRes.data?.length || 0} audit logs.`);

  // 2. Fetch as Company Admin
  const adminRes = await api('/api/audit-logs?viewerRole=admin');
  console.log(`Company Admin view received ${adminRes.data?.length || 0} audit logs.`);

  const masterInAdminView = (adminRes.data || []).some(l => l.role === 'Master Admin' || l.is_master || l.user_id === 'USR-001');
  if (masterInAdminView) {
    console.error('❌ SECURITY FAILURE: Master Admin logs leaked to Company Admin!');
    process.exit(1);
  } else {
    console.log('✅ PASS: Master Admin audit logs are strictly hidden from Company Admin.');
  }

  // 3. Fetch as Site Engineer
  const engRes = await api('/api/audit-logs?viewerRole=engineer');
  const masterInEngView = (engRes.data || []).some(l => l.role === 'Master Admin' || l.is_master || l.user_id === 'USR-001');
  if (masterInEngView) {
    console.error('❌ SECURITY FAILURE: Master Admin logs leaked to Site Engineer!');
    process.exit(1);
  } else {
    console.log('✅ PASS: Master Admin audit logs are strictly hidden from Site Engineer.');
  }

  console.log('🎉 AUDIT TRIAL SECURITY & ISOLATION VERIFIED SUCCESSFULLY!');
}

testAuditIsolation();
