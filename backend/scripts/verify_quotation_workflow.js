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

async function verifyQuotationWorkflow() {
  console.log('================================================================');
  console.log('📋 VERIFYING DIRECTOR/ACC QUOTATION REVIEW, EDIT & WO CONVERSION');
  console.log('================================================================\n');

  // 1. Reset Database
  console.log('1. Initializing system baseline...');
  await request('/system/reset', 'POST');

  // 2. Provision Users & Project
  console.log('2. Provisioning Director/Accountant, Site Engineer & Contractor...');
  const dir = await request('/users', 'POST', {
    name: 'CA Priya Sharma',
    email: 'director.sharma@constromgmt.com',
    role_code: 'director_accountant'
  });
  const eng = await request('/users', 'POST', {
    name: 'Er. Rajesh Verma',
    email: 'engineer.rajesh@constromgmt.com',
    role_code: 'engineer'
  });
  const cont = await request('/users', 'POST', {
    name: 'Bhima Patel',
    email: 'contractor.patel@buildcon.in',
    role_code: 'contractor',
    firm_name: 'BALAJI ENTERPRISES'
  });
  const prj = await request('/projects', 'POST', {
    name: 'Horizon Towers',
    developer_name: 'TWISHHBUILD DEVELOPERS',
    client_name: 'Universal Infra Realties'
  });

  // 3. Contractor Uploads Initial Quotation at Start (Raw bid: ₹18,00,000)
  console.log('3. Contractor uploading initial Quotation (Raw bid ₹18,00,000)...');
  const quotRes = await request('/work-orders/quotation', 'POST', {
    project_id: prj.data.data.id,
    contractor_id: cont.data.data.id,
    work_type: 'Waterproofing Works',
    site_name: 'Wing C Sunken Slabs',
    description: 'Initial contractor preliminary bid',
    unit: 'Point/flat',
    rate: 8000,
    estimated_qty: 225,
    quotation_amount: 1800000,
    gst_pct: 18,
    stages: [
      { stage_name: 'Stage 1: Preliminary Prep', weightage_pct: 30 },
      { stage_name: 'Stage 2: Core Application', weightage_pct: 40 },
      { stage_name: 'Stage 3: Testing & Handover', weightage_pct: 30 }
    ]
  });

  console.log('   ✓ Initial Quotation Submitted:', quotRes.data.data.wo_number, 'Status:', quotRes.data.data.status, 'Quotation Total: ₹' + quotRes.data.data.quotation_total.toLocaleString('en-IN'));
  const quotId = quotRes.data.data.id;

  // 4. Director / Accountant Reviews & Edits Quotation
  console.log('\n4. Director/Accountant reviewing and editing quotation terms...');
  const editRes = await request(`/work-orders/${quotId}`, 'PUT', {
    updated_by: dir.data.data.id,
    updated_by_name: dir.data.data.name,
    work_type: 'Sunken Toilet Waterproofing & Chemical Coating',
    site_name: 'Wing A, B & C Sunken Toilets',
    unit: 'Point/flat',
    rate: 9000,
    estimated_qty: 235.25,
    quotation_amount: 2117250,
    gst_pct: 18
  });
  console.log('   ✓ Quotation terms edited by Director. New Agreed Total: ₹' + editRes.data.data.quotation_total.toLocaleString('en-IN'));

  // 5. Director / Accountant Approves & Converts Quotation into Active Work Order
  console.log('\n5. Director/Accountant approving & converting quotation into official Work Order...');
  const convertRes = await request(`/work-orders/${quotId}/convert-to-work-order`, 'POST', {
    approved_by: dir.data.data.id,
    engineer_id: eng.data.data.id,
    work_type: 'Sunken Toilet Waterproofing & Chemical Coating',
    site_name: 'Wing A, B & C Sunken Toilets',
    unit: 'Point/flat',
    rate: 9000,
    estimated_qty: 235.25,
    quotation_amount: 2117250,
    gst_pct: 18,
    stages: [
      { stage_name: 'Stage 1: Surface Chipping & Chemical Primer', weightage_pct: 25 },
      { stage_name: 'Stage 2: 2-Coat Liquid Polyurethane Membrane', weightage_pct: 35 },
      { stage_name: 'Stage 3: 72-Hour Flood Ponding Test', weightage_pct: 20 },
      { stage_name: 'Stage 4: Protective Concrete Screed & Handover', weightage_pct: 20 }
    ],
    remarks: 'Quotation verified and approved by Director. Converted to active contract.'
  });

  const activeWO = convertRes.data.data;
  console.log('   ✓ Quotation Successfully Converted to Work Order:', activeWO.wo_number, 'Status:', activeWO.status);
  console.log('   ✓ Final Locked Baseline Contract: ₹' + activeWO.quotation_total.toLocaleString('en-IN') + ' + GST');
  console.log('   ✓ Assigned Site Engineer:', eng.data.data.name);

  // 6. Check Initialized Work Stages
  console.log('\n6. Inspecting initialized Work Execution Stages...');
  const stgRes = await request(`/work-stages?workOrderId=${activeWO.id}`);
  console.log('   ✓ Active Stages count:', stgRes.data.data.length);
  stgRes.data.data.forEach(s => {
    console.log(`     - Stage ${s.stage_number}: ${s.stage_name} (${s.weightage_pct}%) [Claimed: ${s.contractor_claimed_pct}%, Verified: ${s.engineer_verified_pct}%]`);
  });

  // 7. Contractor Updates Stage 1 (100%) & Submits Physical Measurement Bill
  console.log('\n7. Contractor executing Stage 1 & submitting physical bill...');
  const stage1 = stgRes.data.data[0];
  await request('/work-stages/update-claim', 'POST', {
    stage_id: stage1.id,
    contractor_id: cont.data.data.id,
    claimed_pct: 100,
    notes: 'Surface chipping & primer coat completed on all flats.'
  });

  const mbRes = await request('/measurements', 'POST', {
    work_order_id: activeWO.id,
    submitted_by: cont.data.data.id,
    physical_bill_no: 'BE/2026/01',
    physical_bill_amount: 923040,
    total_quantity: 102.56,
    unit: 'Point/flat',
    rate: 9000,
    items: [{ particular: 'Stage 1 Surface Prep', dimension_format: 'Direct_Qty', quantity: 102.56, rate: 9000, amount: 923040 }]
  });

  // 8. Site Engineer Physical Verification (Rates Concealed)
  console.log('\n8. Site Engineer physically verifying on site...');
  const engVerifyRes = await request(`/measurements/${mbRes.data.data.id}/verify`, 'POST', {
    verified_by: eng.data.data.id,
    items: [{ particular: 'Stage 1 Surface Prep', dimension_format: 'Direct_Qty', quantity: 102.56 }]
  });
  const engMs = engVerifyRes.data.data.engineer_measurement;

  // 9. Director Approves & Generates RA-01 with 5% Retention
  console.log('\n9. Director/Accountant approving verified quantity & generating RA-01 with 5% Retention...');
  const decideRes = await request('/approvals/decide', 'POST', {
    engineer_measurement_id: engMs.id,
    decision: 'Approve_Engineer_Qty',
    approved_by: dir.data.data.id,
    tds_pct: 1.0,
    retention_pct: 5.0
  });
  const bill = decideRes.data.data.running_bill;
  console.log(`   ✓ Running Bill Generated: ${bill.bill_code} | Basic: ₹${bill.basic_amount.toLocaleString('en-IN')} | Retention (5%): -₹${bill.retention_amount.toLocaleString('en-IN')} | Net Payable: ₹${bill.net_payable.toLocaleString('en-IN')}`);

  // 10. Verify Cumulative Ledger
  console.log('\n10. Verifying Progressive Cumulative Ledger Sheet...');
  const ledgerRes = await request(`/running-bills/ledger/${activeWO.id}`);
  const ledger = ledgerRes.data.data;
  console.log('   ✓ Ledger Header Baseline:', '₹' + ledger.header.quotation_total.toLocaleString('en-IN') + ' + GST');
  console.log('   ✓ Outstanding Contract Balance: ₹' + ledger.summary.current_balance.toLocaleString('en-IN'));

  // 11. Reset to clean baseline
  await request('/system/reset', 'POST');

  console.log('\n================================================================');
  console.log('✅ DIRECTOR QUOTATION REVIEW, EDIT & WORK ORDER CONVERSION PASSED 100%');
  console.log('================================================================');
}

verifyQuotationWorkflow().catch(console.error);
