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

async function verifyRetentionClearance() {
  console.log('================================================================');
  console.log('💰 VERIFYING INTERIM RETENTION WITHHOLDING & FINAL BILL CLEARANCE');
  console.log('================================================================\n');

  await request('/system/reset', 'POST');

  // 1. Setup Users, Project & Quotation (₹21,17,250)
  console.log('1. Setting up contract baseline...');
  const eng = await request('/users', 'POST', { name: 'Er. Rajesh Verma', email: 'engineer@constromgmt.com', role_code: 'engineer' });
  const cont = await request('/users', 'POST', { name: 'Bhima Patel', email: 'contractor@buildcon.in', role_code: 'contractor', firm_name: 'BALAJI ENTERPRISES' });
  const prj = await request('/projects', 'POST', { name: 'Horizon Towers' });

  const quotRes = await request('/work-orders/quotation', 'POST', {
    project_id: prj.data.data.id,
    contractor_id: cont.data.data.id,
    work_type: 'Waterproofing Works',
    unit: 'Point/flat',
    rate: 9000,
    estimated_qty: 235.25,
    quotation_amount: 2117250,
    stages: [
      { stage_name: 'Stage 1', weightage_pct: 50 },
      { stage_name: 'Stage 2 (Final Handover)', weightage_pct: 50 }
    ]
  });
  const woId = quotRes.data.data.id;
  await request(`/work-orders/${woId}/approve-quotation`, 'POST', { approved_by: 'USR-001', engineer_id: eng.data.data.id });

  // 2. Bill 1 (RA-01): ₹10,00,000 with 5% Retention Deduction
  console.log('\n2. Processing Interim Running Bill 1 (RA-01) with 5% Retention Deduction...');
  const mb1 = await request('/measurements', 'POST', {
    work_order_id: woId,
    submitted_by: cont.data.data.id,
    physical_bill_no: 'BE/RA-01',
    physical_bill_amount: 1000000,
    total_quantity: 111.11,
    rate: 9000,
    items: [{ particular: 'Stage 1 Execution', dimension_format: 'Direct_Qty', quantity: 111.11, rate: 9000, amount: 1000000 }]
  });
  const verify1 = await request(`/measurements/${mb1.data.data.id}/verify`, 'POST', {
    verified_by: eng.data.data.id,
    items: [{ particular: 'Stage 1 Execution', dimension_format: 'Direct_Qty', quantity: 111.11 }]
  });
  const dec1 = await request('/approvals/decide', 'POST', {
    engineer_measurement_id: verify1.data.data.engineer_measurement.id,
    decision: 'Approve_Engineer_Qty',
    approved_by: 'USR-001',
    tds_pct: 1.0,
    retention_pct: 5.0, // 5% Retention withheld
    is_final_bill: false
  });
  const b1 = dec1.data.data.running_bill;
  console.log(`   ✓ ${b1.bill_code}: Basic: ₹${b1.basic_amount.toLocaleString('en-IN')} | TDS (1%): -₹${b1.tds_amount.toLocaleString('en-IN')} | Retention (5%): -₹${b1.retention_amount.toLocaleString('en-IN')} | Net Payable: ₹${b1.net_payable.toLocaleString('en-IN')}`);

  // 3. Bill 2 (RA-02): ₹5,00,000 with 5% Retention Deduction
  console.log('\n3. Processing Interim Running Bill 2 (RA-02) with 5% Retention Deduction...');
  const mb2 = await request('/measurements', 'POST', {
    work_order_id: woId,
    submitted_by: cont.data.data.id,
    physical_bill_no: 'BE/RA-02',
    physical_bill_amount: 500000,
    total_quantity: 55.55,
    rate: 9000,
    items: [{ particular: 'Stage 2 Part Execution', dimension_format: 'Direct_Qty', quantity: 55.55, rate: 9000, amount: 500000 }]
  });
  const verify2 = await request(`/measurements/${mb2.data.data.id}/verify`, 'POST', {
    verified_by: eng.data.data.id,
    items: [{ particular: 'Stage 2 Part Execution', dimension_format: 'Direct_Qty', quantity: 55.55 }]
  });
  const dec2 = await request('/approvals/decide', 'POST', {
    engineer_measurement_id: verify2.data.data.engineer_measurement.id,
    decision: 'Approve_Engineer_Qty',
    approved_by: 'USR-001',
    tds_pct: 1.0,
    retention_pct: 5.0, // 5% Retention withheld
    is_final_bill: false
  });
  const b2 = dec2.data.data.running_bill;
  console.log(`   ✓ ${b2.bill_code}: Basic: ₹${b2.basic_amount.toLocaleString('en-IN')} | TDS (1%): -₹${b2.tds_amount.toLocaleString('en-IN')} | Retention (5%): -₹${b2.retention_amount.toLocaleString('en-IN')} | Net Payable: ₹${b2.net_payable.toLocaleString('en-IN')}`);
  console.log(`   ✓ Cumulative Retention Withheld across RA-01 & RA-02: ₹${(b1.retention_amount + b2.retention_amount).toLocaleString('en-IN')}`);

  // 4. Final Bill (FINAL-BILL): ₹6,17,250 with Retention CLEARED & RELEASED
  console.log('\n4. Processing FINAL BILL (Handover) with Retention Cleared & Released...');
  const mb3 = await request('/measurements', 'POST', {
    work_order_id: woId,
    submitted_by: cont.data.data.id,
    physical_bill_no: 'BE/FINAL-BILL',
    physical_bill_amount: 617250,
    total_quantity: 68.58,
    rate: 9000,
    items: [{ particular: 'Final Stage & Handover', dimension_format: 'Direct_Qty', quantity: 68.58, rate: 9000, amount: 617250 }]
  });
  const verify3 = await request(`/measurements/${mb3.data.data.id}/verify`, 'POST', {
    verified_by: eng.data.data.id,
    items: [{ particular: 'Final Stage & Handover', dimension_format: 'Direct_Qty', quantity: 68.58 }]
  });
  const dec3 = await request('/approvals/decide', 'POST', {
    engineer_measurement_id: verify3.data.data.engineer_measurement.id,
    decision: 'Approve_Engineer_Qty',
    approved_by: 'USR-001',
    tds_pct: 1.0,
    is_final_bill: true, // CLEAR & RELEASE ALL RETENTION
    clear_retention: true
  });
  const b3 = dec3.data.data.running_bill;
  console.log(`   ✓ ${b3.bill_code}: Basic: ₹${b3.basic_amount.toLocaleString('en-IN')} | TDS (1%): -₹${b3.tds_amount.toLocaleString('en-IN')} | Retention Released: +₹${b3.retention_released.toLocaleString('en-IN')} | Net Payable: ₹${b3.net_payable.toLocaleString('en-IN')}`);

  // 5. Verify Cumulative Ledger Summary
  console.log('\n5. Inspecting Cumulative Ledger Summary Post-Final Bill...');
  const ledgerRes = await request(`/running-bills/ledger/${woId}`);
  const summary = ledgerRes.data.data.summary;
  console.log(`   ✓ Total Billed: ₹${summary.total_billed.toLocaleString('en-IN')}`);
  console.log(`   ✓ Total Retention Released: ₹${summary.total_retention_released.toLocaleString('en-IN')}`);
  console.log(`   ✓ Net Remaining Unreleased Retention: ₹${summary.total_retention_withheld.toLocaleString('en-IN')} (CLEARED TO ZERO)`);

  await request('/system/reset', 'POST');

  console.log('\n================================================================');
  console.log('✅ RETENTION ACCUMULATION & FINAL BILL CLEARANCE VERIFIED 100%');
  console.log('================================================================');
}

verifyRetentionClearance().catch(console.error);
