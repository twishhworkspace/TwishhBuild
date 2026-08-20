const http = require('http');

function api(path, method = 'GET', body = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(`http://127.0.0.1:5000/api${path}`);
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method: method,
      headers: {
        'Content-Type': 'application/json'
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch(e) {
          resolve({ raw: data });
        }
      });
    });

    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function verifyEditing() {
  console.log('Testing Admin Detail Editing by Master Admin & Profile Card Editing...');

  const testEmail = `rajesh_${Date.now()}@horizoninfra.com`;
  // 1. Create a test company & company admin
  const regRes = await api('/auth/register-company', 'POST', {
    company_name: 'Horizon Infra Corp',
    admin_name: 'Rajesh Sharma',
    email: testEmail,
    password: 'password123',
    phone: '9876543210',
    city: 'Ahmedabad'
  });

  if (!regRes.success) {
    console.error('Registration failed:', regRes);
    process.exit(1);
  }

  const user = regRes.user;
  const firm = regRes.firm;
  console.log(`Created test Company Admin: ${user.name} (${user.id})`);

  // 2. Test Master Admin editing this Company Admin's details
  console.log('1. Master Admin updating Company Admin details...');
  const editRes = await api(`/users/${user.id}`, 'PUT', {
    name: 'Rajesh K. Sharma',
    phone: '9988776655',
    firm_name: 'Horizon Infra Developers LLP',
    gst_no: '24AAAAA0000A1Z5',
    operator_id: 'USR-001',
    operator_name: 'Master Admin'
  });

  if (!editRes.success || editRes.data.name !== 'Rajesh K. Sharma' || editRes.data.firm_name !== 'Horizon Infra Developers LLP') {
    console.error('❌ Master Admin edit failed:', editRes);
    process.exit(1);
  }
  console.log('✅ Master Admin edit succeeded! Updated name:', editRes.data.name, 'Firm:', editRes.data.firm_name);

  // 3. Test Company Admin updating their own profile card details
  console.log('2. Company Admin updating own details from profile card...');
  const selfEditRes = await api(`/users/${user.id}`, 'PUT', {
    name: 'Rajesh Kumar Sharma',
    phone: '8877665544',
    avatar: '👑',
    password: 'newpassword123',
    operator_id: user.id,
    operator_name: 'Rajesh Kumar Sharma'
  });

  if (!selfEditRes.success || selfEditRes.data.avatar !== '👑') {
    console.error('❌ Company Admin self-edit failed:', selfEditRes);
    process.exit(1);
  }
  console.log('✅ Company Admin self-edit succeeded! Avatar:', selfEditRes.data.avatar, 'Name:', selfEditRes.data.name);

  // 4. Clean up test firm & user
  if (firm?.id) {
    await api(`/firms/${firm.id}`, 'DELETE');
    console.log('🧹 Cleaned up test firm.');
  }

  console.log('🎉 ALL EDITING CAPABILITIES VERIFIED 100% SUCCESSFULLY!');
}

verifyEditing();
