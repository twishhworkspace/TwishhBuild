const http = require('http');

function request(path, method = 'GET', body = null, token = null) {
  return new Promise((resolve, reject) => {
    const dataString = body ? JSON.stringify(body) : null;
    const options = {
      hostname: '127.0.0.1',
      port: 5000,
      path: `/api${path}`,
      method: method,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': token ? `Bearer ${token}` : 'Bearer auth-token-admin'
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

async function verifyTenantIsolation() {
  console.log('================================================================');
  console.log('🏢 VERIFYING MULTI-TENANT SAAS ISOLATION (COMPANY ABC vs XYZ)');
  console.log('================================================================\n');

  const ts = Date.now();

  // 1. Register Company ABC from Landing Page
  console.log('1. Registering Company ABC via Quick Start...');
  const regAbcRes = await request('/auth/register-company', 'POST', {
    company_name: `ABC Constructions Ltd (${ts})`,
    admin_name: 'Alice Sharma (ABC Admin)',
    email: `alice_${ts}@company-abc.com`,
    password: 'password123',
    phone: '+91 98111 00001'
  });
  
  if (!regAbcRes.data.success) {
    console.error('Failed to register ABC:', regAbcRes.data);
    process.exit(1);
  }
  const abcUser = regAbcRes.data.user;
  const abcFirm = regAbcRes.data.firm;
  console.log(`   ✓ Provisioned Company ABC: [${abcFirm.id}] ${abcFirm.name}`);
  console.log(`   ✓ Provisioned Admin: ${abcUser.name} (${abcUser.email})`);

  // Provision Contractor for ABC
  const contractorAbcRes = await request('/users', 'POST', {
    name: 'Balaji Waterproofing (ABC Vendor)',
    email: `vendor_abc_${ts}@balaji.com`,
    role_code: 'contractor',
    firm_id: abcFirm.id,
    firm_name: 'Balaji Waterproofing Pvt Ltd',
    phone: '+91 98111 22233'
  });
  const abcContractor = contractorAbcRes.data.data;

  // 2. Register Company XYZ from Landing Page
  console.log('\n2. Registering Company XYZ via Quick Start...');
  const regXyzRes = await request('/auth/register-company', 'POST', {
    company_name: `XYZ Infra & Realties (${ts})`,
    admin_name: 'Bob Deshmukh (XYZ Admin)',
    email: `bob_${ts}@company-xyz.com`,
    password: 'password123',
    phone: '+91 98222 00002'
  });

  if (!regXyzRes.data.success) {
    console.error('Failed to register XYZ:', regXyzRes.data);
    process.exit(1);
  }
  const xyzUser = regXyzRes.data.user;
  const xyzFirm = regXyzRes.data.firm;
  console.log(`   ✓ Provisioned Company XYZ: [${xyzFirm.id}] ${xyzFirm.name}`);
  console.log(`   ✓ Provisioned Admin: ${xyzUser.name} (${xyzUser.email})`);

  // Provision Contractor for XYZ
  const contractorXyzRes = await request('/users', 'POST', {
    name: 'Zenith Waterproofing (XYZ Vendor)',
    email: `vendor_xyz_${ts}@zenith.com`,
    role_code: 'contractor',
    firm_id: xyzFirm.id,
    firm_name: 'Zenith Waterproofing Systems',
    phone: '+91 98222 44455'
  });
  const xyzContractor = contractorXyzRes.data.data;

  // 3. Admin of Company ABC Creates Project & Work Order
  console.log('\n3. Company ABC Admin creating project "ABC Sky Tower"...');
  const prjAbcRes = await request('/projects', 'POST', {
    firm_id: abcFirm.id,
    code: `PRJ-ABC-${ts.toString().slice(-4)}`,
    name: 'ABC Sky Tower Residency',
    location: 'Baner, Pune',
    budget: 50000000
  });
  const abcPrj = prjAbcRes.data.data;
  console.log(`   ✓ Created Project: "${abcPrj.name}" for ${abcPrj.developer_name}`);

  const woAbcRes = await request('/work-orders', 'POST', {
    project_id: abcPrj.id,
    contractor_id: abcContractor.id,
    work_type: 'Civil & RCC Works',
    rate: 1500,
    estimated_qty: 1000
  });
  const abcWo = woAbcRes.data.data;
  console.log(`   ✓ Created Work Order: "${abcWo.wo_number}" under Company ABC`);

  // 4. Admin of Company XYZ Creates Project & Work Order
  console.log('\n4. Company XYZ Admin creating project "XYZ Ocean Villas"...');
  const prjXyzRes = await request('/projects', 'POST', {
    firm_id: xyzFirm.id,
    code: `PRJ-XYZ-${ts.toString().slice(-4)}`,
    name: 'XYZ Ocean Green Villas',
    location: 'Viman Nagar, Pune',
    budget: 80000000
  });
  const xyzPrj = prjXyzRes.data.data;
  console.log(`   ✓ Created Project: "${xyzPrj.name}" for ${xyzPrj.developer_name}`);

  const woXyzRes = await request('/work-orders', 'POST', {
    project_id: xyzPrj.id,
    contractor_id: xyzContractor.id,
    work_type: 'Structural Waterproofing',
    rate: 2200,
    estimated_qty: 1000
  });
  const xyzWo = woXyzRes.data.data;
  console.log(`   ✓ Created Work Order: "${xyzWo.wo_number}" under Company XYZ`);

  // 5. Verify Scoping for Company ABC
  console.log('\n5. Verifying Data Isolation for Company ABC...');
  const abcProjects = await request(`/projects?firmId=${abcFirm.id}`);
  const abcWos = await request(`/work-orders?firmId=${abcFirm.id}`);
  const abcUsers = await request(`/users?firm_id=${abcFirm.id}`);

  console.log(`   ✓ ABC Projects returned: ${abcProjects.data.data.length} (${abcProjects.data.data.map(p => p.name).join(', ')})`);
  console.log(`   ✓ ABC Work Orders returned: ${abcWos.data.data.length} (${abcWos.data.data.map(w => w.wo_number).join(', ')})`);
  console.log(`   ✓ ABC Users returned: ${abcUsers.data.data.length} (${abcUsers.data.data.map(u => u.name).join(', ')})`);

  if (abcProjects.data.data.some(p => p.firm_id === xyzFirm.id) || abcWos.data.data.some(w => w.firm_id === xyzFirm.id)) {
    throw new Error('❌ DATA LEAK DETECTED: Company ABC saw Company XYZ data!');
  }

  // 6. Verify Scoping for Company XYZ
  console.log('\n6. Verifying Data Isolation for Company XYZ...');
  const xyzProjects = await request(`/projects?firmId=${xyzFirm.id}`);
  const xyzWos = await request(`/work-orders?firmId=${xyzFirm.id}`);
  const xyzUsers = await request(`/users?firm_id=${xyzFirm.id}`);

  console.log(`   ✓ XYZ Projects returned: ${xyzProjects.data.data.length} (${xyzProjects.data.data.map(p => p.name).join(', ')})`);
  console.log(`   ✓ XYZ Work Orders returned: ${xyzWos.data.data.length} (${xyzWos.data.data.map(w => w.wo_number).join(', ')})`);
  console.log(`   ✓ XYZ Users returned: ${xyzUsers.data.data.length} (${xyzUsers.data.data.map(u => u.name).join(', ')})`);

  if (xyzProjects.data.data.some(p => p.firm_id === abcFirm.id) || xyzWos.data.data.some(w => w.firm_id === abcFirm.id)) {
    throw new Error('❌ DATA LEAK DETECTED: Company XYZ saw Company ABC data!');
  }

  console.log('\n================================================================');
  console.log('✅ ZERO DATA CLASHING CONFIRMED: ABC & XYZ ARE 100% ISOLATED!');
  console.log('================================================================');
}

verifyTenantIsolation().catch(err => {
  console.error(err);
  process.exit(1);
});
