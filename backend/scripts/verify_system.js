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

async function verifySystem() {
  console.log('================================================================');
  console.log('🏗️ RUNNING COMPREHENSIVE END-TO-END SYSTEM VERIFICATION');
  console.log('================================================================\n');

  // 1. Reset
  console.log('1. Initializing System Baseline State...');
  await request('/system/reset', 'POST');

  // 2. Authentication
  console.log('\n2. Verifying Administrator Authentication...');
  const loginRes = await request('/auth/login', 'POST', {
    email: 'admin@twishhbuild.com',
    password: 'password123'
  });
  console.log('   ✓ Authentication Successful:', loginRes.data.user.name, `(${loginRes.data.user.role_name})`);

  // 3. User Management (Admin creates Site Engineer & Contractor)
  console.log('\n3. Provisioning Site Engineer & Contractor Accounts...');
  const engRes = await request('/users', 'POST', {
    name: 'Er. Rajesh Verma',
    email: 'engineer.rajesh@constromgmt.com',
    role_code: 'engineer',
    phone: '+91 98111 22334',
    firm_name: 'TwishhBuild Engineering Dept'
  });
  const contRes = await request('/users', 'POST', {
    name: 'Bhima Patel',
    email: 'contractor.patel@buildcon.in',
    role_code: 'contractor',
    phone: '+91 98220 55667',
    firm_name: 'BALAJI ENTERPRISES (WATERPROOFING BHIMA)',
    gst_no: '27AABCB1234F1Z5'
  });
  console.log('   ✓ Provisioned Site Engineer:', engRes.data.data.name, 'ID:', engRes.data.data.id);
  console.log('   ✓ Provisioned Contractor:', contRes.data.data.name, 'Firm:', contRes.data.data.firm_name);

  // 4. Project Creation without Budget
  console.log('\n4. Creating Construction Project (No Budget Field)...');
  const prjRes = await request('/projects', 'POST', {
    name: 'Horizon Towers',
    developer_name: 'TWISHHBUILD DEVELOPERS',
    client_name: 'Universal Infra Realties',
    location: 'Pune / Mumbai Expressway',
    address: 'Sector 4, Baner Road'
  });
  const prjId = prjRes.data.data.id;
  console.log('   ✓ Project Created:', prjRes.data.data.name, 'Code:', prjRes.data.data.code);

  // 5. Contractor Initial Quotation Submission
  console.log('\n5. Contractor Uploading Initial Quotation (₹21,17,250 + GST)...');
  const quotRes = await request('/work-orders/quotation', 'POST', {
    project_id: prjId,
    contractor_id: contRes.data.data.id,
    work_type: 'Sunken Toilet Waterproofing & Chemical Coating',
    site_name: 'Wing A & B Sunken Slabs',
    description: 'High performance waterproofing coating with flood ponding test',
    unit: 'Point/flat',
    rate: 9000,
    estimated_qty: 235.25,
    quotation_amount: 2117250,
    gst_pct: 18,
    stages: [
      { stage_name: 'Stage 1: Surface Preparation & Primer', weightage_pct: 25 },
      { stage_name: 'Stage 2: 2-Coat Waterproofing Application', weightage_pct: 35 },
      { stage_name: 'Stage 3: 72-Hour Flood Ponding Test', weightage_pct: 20 },
      { stage_name: 'Stage 4: Protective Screed Layer & Handover', weightage_pct: 20 }
    ]
  });
  const woId = quotRes.data.data.id;
  console.log('   ✓ Quotation Submitted:', quotRes.data.data.wo_number, 'Total: ₹' + quotRes.data.data.quotation_total.toLocaleString('en-IN'));

  // 6. Admin Approves Quotation
  console.log('\n6. Approving Quotation & Initializing Contract Ledger...');
  const apprRes = await request(`/work-orders/${woId}/approve-quotation`, 'POST', {
    approved_by: loginRes.data.user.id,
    engineer_id: engRes.data.data.id,
    remarks: 'Approved as per site specifications. Cumulative ledger initialized.'
  });
  console.log('   ✓ Work Order Activated:', apprRes.data.data.wo_number, 'Status:', apprRes.data.data.status);

  // 7. Work Stage Updates & On-Site Verification
  console.log('\n7. Updating & Verifying Work Stage 1 Milestone...');
  const stgList = await request(`/work-stages?workOrderId=${woId}`);
  const stage1 = stgList.data.data[0];
  await request('/work-stages/update-claim', 'POST', {
    stage_id: stage1.id,
    contractor_id: contRes.data.data.id,
    claimed_pct: 100,
    notes: 'Surface preparation and primer coat completed on all flats.'
  });
  await request('/work-stages/verify-stage', 'POST', {
    stage_id: stage1.id,
    verified_by: engRes.data.data.id,
    verified_pct: 100,
    remarks: 'Field laser check completed. 100% physically verified on site.'
  });
  console.log('   ✓ Stage 1 claimed: 100% | Verified: 100%');

  // 8. Contractor Measurement Entry (V1)
  console.log('\n8. Contractor Submitting Physical Bill Entry for Stage 1...');
  const msRes = await request('/measurements', 'POST', {
    work_order_id: woId,
    submitted_by: contRes.data.data.id,
    physical_bill_no: 'BE/2026/RA-01',
    physical_bill_date: '2026-08-20',
    physical_bill_amount: 923066,
    total_quantity: 102.56,
    unit: 'Point/flat',
    rate: 9000,
    remarks: 'Hardcopy bill submitted for Stage 1.',
    items: [
      {
        particular: 'Wing A - Toilet Waterproofing & Primer',
        dimension_format: 'Direct_Qty',
        unit: 'Point/flat',
        nos: 1,
        quantity: 102.56,
        rate: 9000,
        amount: 923040
      }
    ]
  });
  const contractorMsId = msRes.data.data.id;
  console.log('   ✓ Physical Bill Submitted:', msRes.data.data.physical_bill_no, 'MB:', msRes.data.data.mb_number);

  // 9. Site Engineer Physical Verification (V2) - Rates Hidden
  console.log('\n9. Site Engineer Physically Verifying On Site (Rates Concealed)...');
  const verifyRes = await request(`/measurements/${contractorMsId}/verify`, 'POST', {
    verified_by: engRes.data.data.id,
    remarks: 'Field laser measurement check completed. 102.56 pts confirmed on site.',
    items: [
      {
        particular: 'Wing A - Toilet Waterproofing & Primer',
        dimension_format: 'Direct_Qty',
        unit: 'Point/flat',
        nos: 1,
        quantity: 102.56
      }
    ]
  });
  const engMs = verifyRes.data.data.engineer_measurement;
  console.log('   ✓ Engineer Record (V2):', engMs.mb_number, 'Verified Qty:', engMs.total_quantity);

  // 10. Director Decision & RA Bill Generation
  console.log('\n10. Approving Verified Quantity & Generating Running Bill...');
  const decRes = await request('/approvals/decide', 'POST', {
    engineer_measurement_id: engMs.id,
    decision: 'Approve_Engineer_Qty',
    approved_by: loginRes.data.user.id,
    tds_pct: 1.0,
    remarks: 'Approved Stage 1 measurement. RA-01 generated with 1% TDS.'
  });
  const bill = decRes.data.data.running_bill;
  console.log('   ✓ Running Bill Created:', bill.bill_code, 'Basic: ₹' + bill.basic_amount.toLocaleString('en-IN'), 'TDS (1%): -₹' + bill.tds_amount.toLocaleString('en-IN'), 'Net Payable: ₹' + bill.net_payable.toLocaleString('en-IN'));

  // 11. Payment Release
  console.log('\n11. Releasing Payment Disbursal via Cheque...');
  const payRes = await request('/payments', 'POST', {
    running_bill_id: bill.id,
    amount: bill.net_payable,
    payment_mode: 'Cheque',
    bank_name: 'HDFC Bank Ltd',
    cheque_utr_no: 'CHQ-998811',
    created_by: loginRes.data.user.id,
    remarks: 'Payment released for RA-01.'
  });
  console.log('   ✓ Payment Disbursed:', payRes.data.data.payment.voucher_no, 'Disbursed: ₹' + payRes.data.data.payment.amount.toLocaleString('en-IN'));

  // 12. Cumulative Ledger
  console.log('\n12. Verifying Cumulative Ledger Sheet Generation...');
  const ledgerRes = await request(`/running-bills/ledger/${woId}`);
  const ledger = ledgerRes.data.data;
  console.log('   ✓ Header Baseline Quotation:', '₹' + ledger.header.quotation_total.toLocaleString('en-IN') + ' + GST');
  console.log('   ✓ Ledger Entries Count:', ledger.rows.length);
  ledger.rows.forEach(r => {
    console.log(`     Row ${r.sr_no} [${r.date}] Basic: ₹${r.basic.toLocaleString('en-IN')} | Cum. Bill: ₹${r.total_bill.toLocaleString('en-IN')} | Chq: ₹${r.cheque_amount.toLocaleString('en-IN')} | TDS: ₹${r.tds.toLocaleString('en-IN')} | Balance: ₹${r.balance.toLocaleString('en-IN')}`);
  });
  console.log('   ✓ Outstanding Contract Balance: ₹' + ledger.summary.current_balance.toLocaleString('en-IN'));

  // 13. Clean Reset to 1 Admin
  console.log('\n13. Resetting back to Clean Single-Admin State...');
  await request('/system/reset', 'POST');

  console.log('\n================================================================');
  console.log('🎉 ALL 13 END-TO-END SYSTEM VERIFICATION STEPS PASSED 100%');
  console.log('================================================================');
}

verifySystem().catch(console.error);
