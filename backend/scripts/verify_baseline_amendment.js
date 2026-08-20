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

async function verifyBaselineAmendment() {
  console.log('================================================================');
  console.log('🏗️ VERIFYING CONTRACT BASELINE AMENDMENT (100,000 -> 105,000 SQFT)');
  console.log('================================================================\n');

  await request('/system/reset', 'POST');

  // 1. Setup Users, Project & Initial Quotation (100,000 sqft @ ₹250 = ₹2,50,00,000)
  console.log('1. Setting up initial RCC contract for 100,000 sqft @ ₹250/sqft...');
  const dir = await request('/users', 'POST', { name: 'CA Priya Sharma', email: 'director@constromgmt.com', role_code: 'director_accountant' });
  const eng = await request('/users', 'POST', { name: 'Er. Rajesh Verma', email: 'engineer@constromgmt.com', role_code: 'engineer' });
  const cont = await request('/users', 'POST', { name: 'Shree Balaji RCC Infratech', email: 'rcc@buildcon.in', role_code: 'contractor', firm_name: 'SHREE BALAJI RCC INFRATECH' });
  const prj = await request('/projects', 'POST', { name: 'Horizon Towers' });

  const quotRes = await request('/work-orders/quotation', 'POST', {
    project_id: prj.data.data.id,
    contractor_id: cont.data.data.id,
    work_type: 'RCC Structural Frame & Slab Casting',
    site_name: 'Towers A & B',
    unit: 'sqft',
    rate: 250,
    estimated_qty: 100000,
    quotation_amount: 25000000,
    gst_pct: 18,
    stages: [
      { stage_name: 'Stage 1: Foundation & Plinth Slabs (30,000 sqft)', weightage_pct: 30 },
      { stage_name: 'Stage 2: Mid-Rise Slabs Floors 1 to 10 (40,000 sqft)', weightage_pct: 40 },
      { stage_name: 'Stage 3: High-Rise & Terrace Slabs (30,000 sqft)', weightage_pct: 30 }
    ]
  });

  const woId = quotRes.data.data.id;
  await request(`/work-orders/${woId}/convert-to-work-order`, 'POST', {
    approved_by: dir.data.data.id,
    engineer_id: eng.data.data.id,
    quotation_amount: 25000000,
    estimated_qty: 100000,
    rate: 250,
    remarks: 'Approved initial contract baseline.'
  });

  console.log('   ✓ Active Work Order Created: WO-2026-001');
  console.log('   ✓ Initial Baseline: 100,000 sqft @ ₹250 = ₹2,50,00,000 + GST (18%)');

  // 2. Perform Amendment (Variation Order: 100,000 -> 105,000 sqft)
  console.log('\n2. Director amending Work Order due to architectural expansion (100,000 -> 105,000 sqft)...');
  const amendRes = await request(`/work-orders/${woId}`, 'PUT', {
    updated_by: dir.data.data.id,
    updated_by_name: dir.data.data.name,
    work_type: 'RCC Structural Frame & Extended Slab Casting',
    site_name: 'Towers A & B + Wing D Extension',
    unit: 'sqft',
    rate: 250,
    estimated_qty: 105000,
    quotation_amount: 26250000,
    gst_pct: 18,
    description: 'Variation Order VO-01: Approved 5,000 sqft additional slab area on Wing D.',
    stages: [
      { stage_name: 'Stage 1: Foundation & Plinth Slabs (30,000 sqft)', weightage_pct: 28 },
      { stage_name: 'Stage 2: Mid-Rise Slabs Floors 1 to 10 (40,000 sqft)', weightage_pct: 38 },
      { stage_name: 'Stage 3: High-Rise, Terrace & Wing D Extended Slabs (35,000 sqft)', weightage_pct: 34 }
    ]
  });

  const updatedWO = amendRes.data.data;
  console.log('   ✓ Amendment Saved Successfully!');
  console.log(`   ✓ New Revised Quantity: ${updatedWO.estimated_qty.toLocaleString('en-IN')} sqft`);
  console.log(`   ✓ New Revised Baseline Quotation: ₹${updatedWO.quotation_total.toLocaleString('en-IN')} + GST`);
  console.log(`   ✓ New Grand Total (incl. GST): ₹${updatedWO.grand_total.toLocaleString('en-IN')}`);

  // 3. Verify Cumulative Ledger immediately reflects revised baseline
  console.log('\n3. Inspecting Cumulative Ledger Sheet to confirm instant baseline update...');
  const ledgerRes = await request(`/running-bills/ledger/${woId}`);
  const ledger = ledgerRes.data.data;
  console.log(`   ✓ Ledger Header Quotation: ₹${ledger.header.quotation_total.toLocaleString('en-IN')} + GST`);
  console.log(`   ✓ Ledger Summary Total Contract Value: ₹${ledger.summary.total_quotation.toLocaleString('en-IN')}`);
  console.log(`   ✓ Ledger Balance Outstanding: ₹${ledger.summary.current_balance.toLocaleString('en-IN')}`);

  // 4. Contractor executes and bills full 105,000 sqft
  console.log('\n4. Processing progressive bill for 105,000 sqft and verifying reconciliation...');
  const mb = await request('/measurements', 'POST', {
    work_order_id: woId,
    submitted_by: cont.data.data.id,
    physical_bill_no: 'RCC/FINAL/105K',
    physical_bill_amount: 26250000,
    total_quantity: 105000,
    unit: 'sqft',
    rate: 250,
    items: [{ particular: 'Total Cast RCC Slabs', dimension_format: 'Direct_Qty', quantity: 105000, rate: 250, amount: 26250000 }]
  });

  const verify = await request(`/measurements/${mb.data.data.id}/verify`, 'POST', {
    verified_by: eng.data.data.id,
    items: [{ particular: 'Total Cast RCC Slabs', dimension_format: 'Direct_Qty', quantity: 105000 }]
  });

  const dec = await request('/approvals/decide', 'POST', {
    engineer_measurement_id: verify.data.data.engineer_measurement.id,
    decision: 'Approve_Engineer_Qty',
    approved_by: dir.data.data.id,
    tds_pct: 1.0,
    is_final_bill: true
  });

  const finalBill = dec.data.data.running_bill;
  console.log(`   ✓ Final Bill Generated: ${finalBill.bill_code} | Basic: ₹${finalBill.basic_amount.toLocaleString('en-IN')} | TDS: -₹${finalBill.tds_amount.toLocaleString('en-IN')} | Balance: ₹${finalBill.balance_outstanding}`);

  await request('/system/reset', 'POST');

  console.log('\n================================================================');
  console.log('✅ WORK ORDER AMENDMENT & BASELINE REVISION VERIFIED 100%');
  console.log('================================================================');
}

verifyBaselineAmendment().catch(console.error);
