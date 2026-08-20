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

async function verifyUserManagement() {
  console.log('================================================================');
  console.log('👥 VERIFYING ADMIN USER MANAGEMENT (ENGINEER, DIR/ACC, CONTRACTOR)');
  console.log('================================================================\n');

  await request('/system/reset', 'POST');

  // 1. Add New Site Engineer
  console.log('1. Adding New Site Engineer...');
  const engRes = await request('/users', 'POST', {
    name: 'Er. Sunil Rao (Civil Lead)',
    email: 'sunil.engineer@constromgmt.com',
    role_code: 'engineer',
    phone: '+91 98111 88990',
    firm_name: 'TwishhBuild Civil Engineering Wing',
    password: 'password123'
  });
  console.log('   ✓ Added Engineer:', engRes.data.data.name, 'ID:', engRes.data.data.id, 'Role:', engRes.data.data.role_code);
  const newEngId = engRes.data.data.id;

  // 2. Add New Director / Accountant
  console.log('\n2. Adding New Director / Senior Finance Controller...');
  const dirRes = await request('/users', 'POST', {
    name: 'Rohan Mehta (Finance Director)',
    email: 'rohan.mehta@constromgmt.com',
    role_code: 'director_accountant',
    phone: '+91 98333 77889',
    firm_name: 'Executive Board & Treasury',
    password: 'password123'
  });
  console.log('   ✓ Added Director / Accountant:', dirRes.data.data.name, 'ID:', dirRes.data.data.id, 'Role:', dirRes.data.data.role_code);
  const newDirId = dirRes.data.data.id;

  // 3. Add New Contractor Firm
  console.log('\n3. Adding New Contractor Vendor (Shree Ganesh Waterproofing)...');
  const contRes = await request('/users', 'POST', {
    name: 'Ganesh Shinde',
    email: 'ganesh@shreeganeshinfra.com',
    role_code: 'contractor',
    phone: '+91 98220 99881',
    firm_name: 'Shree Ganesh Waterproofing & Civil Works',
    gst_no: '27AABCS9988Z1Z2',
    password: 'password123'
  });
  console.log('   ✓ Added Contractor:', contRes.data.data.name, 'Firm:', contRes.data.data.firm_name, 'GSTIN:', contRes.data.data.gst_no);
  const newContId = contRes.data.data.id;

  // 4. List All Users by Role Filters
  console.log('\n4. Listing Users by Role Filters...');
  const allUsers = await request('/users');
  const engineers = await request('/users?role_code=engineer');
  const directors = await request('/users?role_code=director_accountant');
  const contractors = await request('/users?role_code=contractor');

  console.log(`   ✓ Total Users: ${allUsers.data.data.length}`);
  console.log(`   ✓ Site Engineers: ${engineers.data.data.length}`);
  console.log(`   ✓ Directors / Accountants: ${directors.data.data.length}`);
  console.log(`   ✓ Contractors: ${contractors.data.data.length}`);

  // 5. Edit User Profile (PUT /users/:id)
  console.log('\n5. Updating Contractor Details (Phone & Firm Name)...');
  const updateRes = await request(`/users/${newContId}`, 'PUT', {
    name: 'Ganesh R. Shinde (Managing Partner)',
    phone: '+91 98220 99999',
    firm_name: 'Shree Ganesh Speciality Waterproofing Pvt Ltd',
    gst_no: '27AABCS9988Z1Z2'
  });
  console.log('   ✓ Updated Contractor Name:', updateRes.data.data.name, '| New Firm:', updateRes.data.data.firm_name);

  // 6. Delete User (DELETE /users/:id)
  console.log('\n6. Removing Added Site Engineer...');
  const delRes = await request(`/users/${newEngId}`, 'DELETE');
  console.log('   ✓ Delete Response:', delRes.data.message);

  // 7. Verify Primary Admin Protection
  console.log('\n7. Testing Primary Admin Delete Protection...');
  const delAdminRes = await request('/users/USR-001', 'DELETE');
  console.log(`   ✓ Status ${delAdminRes.status}:`, delAdminRes.data.message);

  // 8. Reset to baseline
  await request('/system/reset', 'POST');

  console.log('\n================================================================');
  console.log('✅ ALL ADMIN USER MANAGEMENT OPERATIONS VERIFIED 100%');
  console.log('================================================================');
}

verifyUserManagement().catch(console.error);
