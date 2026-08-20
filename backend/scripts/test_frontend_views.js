const fs = require('fs');
const path = require('path');

// Setup mock browser DOM environment
global.document = {
  getElementById: (id) => ({
    textContent: '',
    innerHTML: '',
    style: {},
    classList: {
      add: () => {},
      remove: () => {}
    },
    querySelectorAll: () => []
  }),
  querySelectorAll: () => [],
  addEventListener: () => {}
};
global.localStorage = {
  getItem: () => 'admin',
  setItem: () => {}
};
global.window = global;

// Load app.js and views
global.app = null;
global.adminView = null;
global.engineerView = null;
global.directorView = null;
global.contractorView = null;
global.stagesView = null;
global.auditView = null;
global.printsView = null;

eval(fs.readFileSync(path.join(__dirname, '../../frontend/js/app.js'), 'utf8') + '; global.app = app;');
eval(fs.readFileSync(path.join(__dirname, '../../frontend/js/views/admin.js'), 'utf8') + '; global.adminView = adminView;');
eval(fs.readFileSync(path.join(__dirname, '../../frontend/js/views/engineer.js'), 'utf8') + '; global.engineerView = engineerView;');
eval(fs.readFileSync(path.join(__dirname, '../../frontend/js/views/director.js'), 'utf8') + '; global.directorView = directorView;');
eval(fs.readFileSync(path.join(__dirname, '../../frontend/js/views/contractor.js'), 'utf8') + '; global.contractorView = contractorView;');
eval(fs.readFileSync(path.join(__dirname, '../../frontend/js/views/stages.js'), 'utf8') + '; global.stagesView = stagesView;');
eval(fs.readFileSync(path.join(__dirname, '../../frontend/js/views/audit.js'), 'utf8') + '; global.auditView = auditView;');
eval(fs.readFileSync(path.join(__dirname, '../../frontend/js/views/prints.js'), 'utf8') + '; global.printsView = printsView;');

// Mock app.api
const http = require('http');
app.api = function(endpoint, method = 'GET', data = null) {
  return new Promise((resolve) => {
    const dataString = data ? JSON.stringify(data) : null;
    const req = http.request({
      hostname: '127.0.0.1',
      port: 5000,
      path: `/api${endpoint}`,
      method: method,
      headers: { 'Content-Type': 'application/json' }
    }, (res) => {
      let d = '';
      res.on('data', chunk => d += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(d));
        } catch (e) {
          resolve({ success: false, message: d });
        }
      });
    });
    req.on('error', (e) => resolve({ success: false, message: e.message }));
    if (dataString) req.write(dataString);
    req.end();
  });
};

app.currentRole = 'admin';
app.currentUser = { id: 'USR-001', name: 'Vikramaditya Singhania', role_code: 'admin' };

async function runTests() {
  console.log('--- Admin Views ---');
  app.currentRole = 'admin';
  await adminView.renderDashboard();
  console.log('✓ adminView.renderDashboard OK');
  await adminView.renderProjects();
  console.log('✓ adminView.renderProjects OK');
  await adminView.renderWorkOrders();
  console.log('✓ adminView.renderWorkOrders OK');
  await adminView.renderUsers();
  console.log('✓ adminView.renderUsers OK');

  console.log('--- Engineer Views ---');
  app.currentRole = 'engineer';
  await engineerView.renderDashboard();
  console.log('✓ engineerView.renderDashboard OK');
  await engineerView.renderPendingSubmissions();
  console.log('✓ engineerView.renderPendingSubmissions OK');

  console.log('--- Director Views ---');
  app.currentRole = 'director_accountant';
  await directorView.renderDashboard();
  console.log('✓ directorView.renderDashboard OK');
  await directorView.renderPendingApprovals();
  console.log('✓ directorView.renderPendingApprovals OK');
  await directorView.renderRunningBills();
  console.log('✓ directorView.renderRunningBills OK');
  await directorView.renderDlpWarranties();
  console.log('✓ directorView.renderDlpWarranties OK');
  await directorView.renderPayments();
  console.log('✓ directorView.renderPayments OK');

  console.log('--- Contractor Views ---');
  app.currentRole = 'contractor';
  await contractorView.renderDashboard();
  console.log('✓ contractorView.renderDashboard OK');
  await contractorView.renderMeasurementsList();
  console.log('✓ contractorView.renderMeasurementsList OK');

  console.log('--- Stages & Audit ---');
  await stagesView.renderStagesScreen();
  console.log('✓ stagesView.renderStagesScreen OK');
  await auditView.renderAuditTrail();
  console.log('✓ auditView.renderAuditTrail OK');

  console.log('\n🎉 ALL FRONTEND VIEWS RENDERED 100% WITHOUT ERRORS');
}

runTests();
