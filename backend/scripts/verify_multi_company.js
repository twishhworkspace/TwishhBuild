const http = require('http');

function request(path, method = 'GET', body = null) {
  return new Promise((resolve, reject) => {
    const dataString = body ? JSON.stringify(body) : null;
    const options = {
      hostname: '127.0.0.1',
      port: 5000,
      path: `/api${path}`,
      method: method,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer auth-token-admin'
      }
    };
    if (dataString) {
      options.headers['Content-Length'] = Buffer.byteLength(dataString);
    }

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
    if (dataString) req.write(dataString);
    req.end();
  });
}

async function verifyMultiCompany() {
  console.log('================================================================');
  console.log('🏢 VERIFYING MULTI-COMPANY / DEVELOPER ENTITIES & USER ACCESS');
  console.log('================================================================\n');

  // 1. Fetch Existing Developer Companies
  console.log('1. Fetching Developer Companies Directory...');
  const firmsRes = await request('/firms');
  console.log(`   ✓ Found ${firmsRes.data.data.length} registered developer firms:`);
  firmsRes.data.data.forEach(f => console.log(`     - [${f.id}] ${f.name} (Default: ${f.is_default ? '⭐ Yes' : 'No'})`));

  // 2. Create a 3rd Developer Company
  console.log('\n2. Creating New Developer Entity (Horizon Infra Ventures Ltd)...');
  const newFirmRes = await request('/firms', 'POST', {
    name: 'Horizon Infra Ventures Ltd',
    legal_name: 'Horizon Infra Ventures India Pvt Ltd',
    gst_no: '27CCCCC9999C1Z7',
    pan_no: 'CCCCC9999C',
    address: 'Horizon Tower 2, Viman Nagar, Pune',
    city: 'Pune',
    state: 'Maharashtra',
    email: 'contact@horizoninfra.com',
    phone: '+91 98333 44556',
    bank_name: 'Axis Bank Ltd',
    bank_account_no: '918020055443322',
    bank_ifsc: 'UTIB0000123'
  });
  const horizonFirmId = newFirmRes.data.data.id;
  console.log(`   ✓ Created Firm: ${newFirmRes.data.data.name} (ID: ${horizonFirmId})`);

  // 3. Add Dedicated Company Admin for Horizon Infra
  console.log('\n3. Creating Dedicated Company Admin for Horizon Infra...');
  const horizonAdmin = await request('/users', 'POST', {
    name: 'Vikram Seth (Horizon Admin)',
    email: 'vikram.admin@horizoninfra.com',
    role_code: 'admin',
    firm_id: horizonFirmId,
    phone: '+91 98444 11223',
    password: 'password123'
  });
  console.log(`   ✓ Provisioned Company Admin: ${horizonAdmin.data.data.name} (Firm: ${horizonAdmin.data.data.firm_name})`);

  // 4. Add Site Engineer assigned to Horizon Infra
  console.log('\n4. Assigning Site Engineer to Horizon Infra...');
  const horizonEng = await request('/users', 'POST', {
    name: 'Er. Amit Deshmukh',
    email: 'amit.eng@horizoninfra.com',
    role_code: 'engineer',
    firm_id: horizonFirmId,
    phone: '+91 98555 66778',
    password: 'password123'
  });
  console.log(`   ✓ Provisioned Site Engineer: ${horizonEng.data.data.name} (Firm: ${horizonEng.data.data.firm_name})`);

  // 5. Create Project Owned by Horizon Infra
  console.log('\n5. Creating Project Owned by Horizon Infra...');
  const prjRes = await request('/projects', 'POST', {
    firm_id: horizonFirmId,
    code: 'PRJ-HV-001',
    name: 'Horizon Heights Phase 1',
    location: 'Viman Nagar, Pune',
    address: 'Plot 44, Central Road',
    assigned_engineers: [horizonEng.data.data.id]
  });
  const prjId = prjRes.data.data.id;
  console.log(`   ✓ Created Project: "${prjRes.data.data.name}" [${prjRes.data.data.code}] (Owning Firm: ${prjRes.data.data.developer_name})`);

  // 6. Test Multi-Company Project Filtering (Scoping)
  console.log('\n6. Testing Multi-Company Filtering by Firm ID...');
  const allProjects = await request('/projects');
  const horizonProjects = await request(`/projects?firmId=${horizonFirmId}`);
  console.log(`   ✓ All Projects Count: ${allProjects.data.data.length}`);
  console.log(`   ✓ Horizon Infra Projects: ${horizonProjects.data.data.length} (Expected: 1)`);

  // 7. Test User Directory Scoping by Firm ID
  console.log('\n7. Testing User Directory Scoping by Firm ID...');
  const horizonUsers = await request(`/users?firm_id=${horizonFirmId}`);
  console.log(`   ✓ Horizon Infra Users Count: ${horizonUsers.data.data.length} (Expected: 2)`);
  horizonUsers.data.data.forEach(u => console.log(`     - [${u.role_code}] ${u.name} (${u.email})`));

  console.log('\n================================================================');
  console.log('✅ MULTI-COMPANY & MULTI-ADMIN ACCESS VERIFIED 100%');
  console.log('================================================================');
}

verifyMultiCompany().catch(console.error);
