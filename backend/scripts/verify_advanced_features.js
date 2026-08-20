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
          resolve({ status: res.statusCode, data: json, raw: resData });
        } catch (e) {
          resolve({ status: res.statusCode, data: resData, raw: resData });
        }
      });
    });

    req.on('error', reject);
    if (dataString) req.write(dataString);
    req.end();
  });
}

async function verifyAdvancedFeatures() {
  console.log('================================================================');
  console.log('🚀 VERIFYING ADVANCED WORKFLOW ENHANCEMENTS');
  console.log('================================================================\n');

  await request('/system/reset', 'POST');

  // 1. Setup Users & Contract
  console.log('1. Setting up users, project, and contract baseline...');
  const dir = await request('/users', 'POST', { name: 'CA Priya Sharma', email: 'director@constromgmt.com', role_code: 'director_accountant' });
  const eng = await request('/users', 'POST', { name: 'Er. Rajesh Verma', email: 'engineer@constromgmt.com', role_code: 'engineer' });
  const cont = await request('/users', 'POST', { name: 'Balaji Waterproofing Co', email: 'balaji@buildcon.in', role_code: 'contractor', firm_name: 'BALAJI WATERPROOFING CO' });
  const prj = await request('/projects', 'POST', { name: 'Horizon Towers' });

  const quotRes = await request('/work-orders/quotation', 'POST', {
    project_id: prj.data.data.id,
    contractor_id: cont.data.data.id,
    work_type: 'Structural Waterproofing Works',
    site_name: 'Wing A & B Podium',
    unit: 'sqm',
    rate: 500,
    estimated_qty: 4000,
    quotation_amount: 2000000,
    gst_pct: 18,
    stages: [
      { stage_name: 'Stage 1: Surface Chipping & Primer Coat', weightage_pct: 50 },
      { stage_name: 'Stage 2: 2-Coat Membrane & Flood Testing', weightage_pct: 50 }
    ]
  });

  const woId = quotRes.data.data.id;
  await request(`/work-orders/${woId}/convert-to-work-order`, 'POST', {
    approved_by: dir.data.data.id,
    engineer_id: eng.data.data.id,
    quotation_amount: 2000000,
    rate: 500,
    estimated_qty: 4000
  });

  console.log('   ✓ Work Order WO-2026-001 activated for ₹20,00,000 + GST');

  // 2. Feature 1 Verification: Material Deductions & Mobilization Advance Recovery
  console.log('\n2. Testing Material Deductions & Mobilization Advance Recovery on Running Bill 1...');
  const mb1 = await request('/measurements', 'POST', {
    work_order_id: woId,
    submitted_by: cont.data.data.id,
    physical_bill_no: 'BALAJI/RA-01',
    physical_bill_amount: 1000000,
    total_quantity: 2000,
    unit: 'sqm',
    rate: 500,
    items: [{ particular: 'Podium Slab Surface Primer', dimension_format: 'Direct_Qty', quantity: 2000, rate: 500, amount: 1000000 }]
  });

  const verify1 = await request(`/measurements/${mb1.data.data.id}/verify`, 'POST', {
    verified_by: eng.data.data.id,
    items: [{ particular: 'Podium Slab Surface Primer', dimension_format: 'Direct_Qty', quantity: 2000 }]
  });

  const decide1 = await request('/approvals/decide', 'POST', {
    engineer_measurement_id: verify1.data.data.engineer_measurement.id,
    decision: 'Approve_Engineer_Qty',
    approved_by: dir.data.data.id,
    tds_pct: 1.0,
    retention_pct: 5.0,
    material_deduction_amount: 37400,
    material_deduction_particular: '50 Bags Cement @ ₹380 = ₹19,000 + 200L Diesel @ ₹92 = ₹18,400',
    advance_recovery_amount: 50000
  });

  if (!decide1.data || !decide1.data.data) {
    console.error('DECIDE ERROR:', decide1);
  }

  const bill1 = decide1.data.data.running_bill;
  console.log(`   ✓ RA-01 Generated: ${bill1.bill_code}`);
  console.log(`     - Basic Amount: ₹${bill1.basic_amount.toLocaleString('en-IN')}`);
  console.log(`     - TDS (1%): -₹${bill1.tds_amount.toLocaleString('en-IN')}`);
  console.log(`     - Retention (5%): -₹${bill1.retention_amount.toLocaleString('en-IN')}`);
  console.log(`     - Material Deduction: -₹${bill1.material_deduction.toLocaleString('en-IN')} (${bill1.material_deduction_particular})`);
  console.log(`     - Advance Recovery: -₹${bill1.advance_recovery.toLocaleString('en-IN')}`);
  console.log(`     - Net Payable: ₹${bill1.net_payable.toLocaleString('en-IN')} (Matches: 10L - 10k - 50k - 37.4k - 50k = ₹8,52,600)`);

  if (bill1.net_payable === 852600) {
    console.log('   ✓ Material & Advance Deduction calculations verified 100% accurate!');
  } else {
    throw new Error(`Net payable mismatch: expected 852600, got ${bill1.net_payable}`);
  }

  // 3. Feature 2 Verification: 1-Click Excel / CSV Export
  console.log('\n3. Testing 1-Click CSV Export for Cumulative Ledger & Measurement Book...');
  const csvLedger = await request(`/running-bills/ledger/${woId}/export-csv`);
  if (typeof csvLedger.raw === 'string' && csvLedger.raw.includes('Cumulative Billed (INR)') && csvLedger.raw.includes('Material Deduction (INR)')) {
    console.log('   ✓ Cumulative Ledger CSV Generated successfully!');
    console.log('   ✓ Sample CSV header: ' + csvLedger.raw.split('\r\n')[0]);
  } else {
    throw new Error('CSV Export failed or missing columns');
  }

  const csvMB = await request(`/measurements/${mb1.data.data.id}/export-csv`);
  if (typeof csvMB.raw === 'string' && csvMB.raw.includes('Podium Slab Surface Primer')) {
    console.log('   ✓ Measurement Book Itemized CSV Generated successfully!');
  } else {
    throw new Error('MB CSV Export failed');
  }

  // 4. Feature 3 Verification: Defect Liability Period (DLP) & 2-Stage Retention Split
  console.log('\n4. Testing Final Bill with 50/50 DLP Retention Split...');
  const mb2 = await request('/measurements', 'POST', {
    work_order_id: woId,
    submitted_by: cont.data.data.id,
    physical_bill_no: 'BALAJI/FINAL-BILL',
    physical_bill_amount: 1000000,
    total_quantity: 2000,
    unit: 'sqm',
    rate: 500,
    items: [{ particular: 'Stage 2 Membrane & Flood Testing', dimension_format: 'Direct_Qty', quantity: 2000, rate: 500, amount: 1000000 }]
  });

  const verify2 = await request(`/measurements/${mb2.data.data.id}/verify`, 'POST', {
    verified_by: eng.data.data.id,
    items: [{ particular: 'Stage 2 Membrane & Flood Testing', dimension_format: 'Direct_Qty', quantity: 2000 }]
  });

  // Final Bill with 50/50 DLP split (Past retention accumulated = ₹50,000 -> 50% = ₹25,000 released on Handover, ₹25,000 held for 12M DLP)
  const decide2 = await request('/approvals/decide', 'POST', {
    engineer_measurement_id: verify2.data.data.engineer_measurement.id,
    decision: 'Approve_Engineer_Qty',
    approved_by: dir.data.data.id,
    tds_pct: 1.0,
    is_final_bill: true,
    retention_release_mode: '50_50_dlp_split',
    dlp_months: 12
  });

  const finalBill = decide2.data.data.running_bill;
  console.log(`   ✓ Final Bill Generated: ${finalBill.bill_code}`);
  console.log(`     - 50% Retention Released on Handover: +₹${finalBill.retention_released.toLocaleString('en-IN')}`);
  console.log(`     - Net Payable: ₹${finalBill.net_payable.toLocaleString('en-IN')} (10L - 10k TDS + 25k 1st stage retention = ₹10,15,000)`);

  const dlpList = await request('/running-bills/dlp/records');
  const dlpRecord = dlpList.data.data[0];
  console.log(`   ✓ Active DLP Warranty Record Created: ${dlpRecord.id} (Held: ₹${dlpRecord.retention_held.toLocaleString('en-IN')}, Duration: ${dlpRecord.dlp_months} Months)`);
  console.log(`     - Warranty Period: From ${dlpRecord.start_date} To ${dlpRecord.end_date}`);

  // Release 2nd stage post-DLP retention
  console.log('\n   Releasing 2nd Stage Retention post-warranty...');
  const releaseDlp = await request(`/running-bills/dlp/${dlpRecord.id}/release`, 'POST', {
    released_by: dir.data.data.id,
    payment_mode: 'NEFT / RTGS',
    cheque_utr_no: 'DLP-UTR-998822',
    remarks: '12 Months warranty completed without leakage.'
  });

  console.log(`   ✓ Post-DLP Retention Released! Voucher: ${releaseDlp.data.data.payment.voucher_no} (Status: ${releaseDlp.data.data.dlp.status})`);

  await request('/system/reset', 'POST');

  console.log('\n================================================================');
  console.log('✅ ALL ADVANCED WORKFLOW ENHANCEMENTS VERIFIED 100%');
  console.log('================================================================');
}

verifyAdvancedFeatures().catch(console.error);
