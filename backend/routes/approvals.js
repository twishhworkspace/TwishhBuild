const express = require('express');
const router = express.Router();
const { db, saveDB, nextId, addAuditLog } = require('../../database/connection');

// Get all verified measurements awaiting Director / Accountant decision
router.get('/pending', (req, res) => {
  const { firm_id, firmId } = req.query;
  const targetFirmId = firm_id || firmId;
  let verifiedEngineerMeasurements = db.measurements.filter(m => m.version_type === 'Engineer' && m.status === 'Submitted');

  if (targetFirmId && targetFirmId !== 'all') {
    const firmProjects = db.projects.filter(p => p.firm_id === targetFirmId || (!p.firm_id && db.firms?.find(f => f.is_default)?.id === targetFirmId)).map(p => p.id);
    const firmWos = db.work_orders.filter(w => firmProjects.includes(w.project_id)).map(w => w.id);
    verifiedEngineerMeasurements = verifiedEngineerMeasurements.filter(m => firmWos.includes(m.work_order_id));
  }

  const pendingList = verifiedEngineerMeasurements.map(engMs => {
    const contractorMs = db.measurements.find(m => m.id === engMs.parent_measurement_id);
    const wo = db.work_orders.find(w => w.id === engMs.work_order_id);
    const project = wo ? db.projects.find(p => p.id === wo.project_id) : null;
    const contractor = contractorMs ? db.users.find(u => u.id === contractorMs.submitted_by) : null;
    const engineer = db.users.find(u => u.id === engMs.submitted_by);

    const cQty = contractorMs ? contractorMs.total_quantity : 0;
    const eQty = engMs.total_quantity;
    const cAmt = contractorMs ? contractorMs.total_amount : 0;
    const eAmt = engMs.total_amount;

    return {
      engineer_measurement_id: engMs.id,
      contractor_measurement_id: contractorMs ? contractorMs.id : null,
      mb_number: engMs.mb_number,
      work_order_id: wo ? wo.id : null,
      work_order_number: wo ? wo.wo_number : '',
      work_type: wo ? wo.work_type : '',
      site_name: wo ? wo.site_name : '',
      project_name: project ? project.name : '',
      contractor_name: contractor ? contractor.name : 'Contractor',
      contractor_firm: contractor ? contractor.firm_name : (wo ? wo.firm_name : ''),
      engineer_name: engineer ? engineer.name : 'Engineer',
      contractor_quantity: cQty,
      engineer_quantity: eQty,
      rate: engMs.agreed_rate || (wo ? wo.rate : 0),
      contractor_amount: cAmt,
      engineer_amount: eAmt,
      quantity_diff: cQty - eQty,
      amount_diff: cAmt - eAmt,
      contractor_remarks: contractorMs ? contractorMs.remarks : '',
      engineer_remarks: engMs.remarks,
      submitted_at: engMs.submitted_at
    };
  });

  res.json({ success: true, data: pendingList });
});

// Director / Accountant Decision Hub
// Decisions: 'Approve_Engineer_Qty' | 'Approve_Contractor_Qty' | 'Request_Remeasurement' | 'Reject'
router.post('/decide', (req, res) => {
  const {
    engineer_measurement_id,
    decision,
    approved_by,
    remarks,
    tds_pct,
    retention_pct
  } = req.body;

  const engMs = db.measurements.find(m => m.id === engineer_measurement_id);
  if (!engMs) return res.status(404).json({ success: false, message: 'Engineer verification record not found' });

  const contractorMs = db.measurements.find(m => m.id === engMs.parent_measurement_id);
  const wo = db.work_orders.find(w => w.id === engMs.work_order_id);
  const project = wo ? db.projects.find(p => p.id === wo.project_id) : null;
  const approver = db.users.find(u => u.id === approved_by);

  let approvedQty = 0;
  let approvedAmt = 0;
  let status = 'Approved';

  if (decision === 'Approve_Engineer_Qty') {
    approvedQty = engMs.total_quantity;
    approvedAmt = engMs.total_amount;
  } else if (decision === 'Approve_Contractor_Qty') {
    approvedQty = contractorMs ? contractorMs.total_quantity : engMs.total_quantity;
    approvedAmt = contractorMs ? contractorMs.total_amount : engMs.total_amount;
  } else if (decision === 'Request_Remeasurement') {
    status = 'Remeasurement_Requested';
    engMs.status = 'Remeasurement_Requested';
    if (contractorMs) contractorMs.status = 'Remeasurement_Requested';
  } else if (decision === 'Reject') {
    status = 'Rejected';
    engMs.status = 'Rejected';
    if (contractorMs) contractorMs.status = 'Rejected';
  }

  const approval = {
    id: nextId('approvals', 'APP'),
    measurement_id: engMs.id,
    contractor_measurement_id: contractorMs ? contractorMs.id : null,
    engineer_measurement_id: engMs.id,
    approved_by,
    approver_name: approver ? approver.name : 'Director / Accountant',
    approved_quantity: approvedQty,
    approved_rate: wo ? wo.rate : 0,
    approved_amount: approvedAmt,
    decision_type: decision,
    status: status,
    remarks: remarks || '',
    approved_at: new Date().toISOString()
  };

  db.approvals.push(approval);

  let generatedBill = null;

  if (status === 'Approved') {
    engMs.status = 'Approved';
    if (contractorMs) contractorMs.status = 'Approved';

    const isFinalBill = Boolean(req.body.is_final_bill || req.body.clear_retention);
    const existingBills = db.running_bills.filter(b => b.work_order_id === wo.id);
    const existingCumulativeBilled = existingBills.reduce((sum, b) => sum + (b.basic_amount || 0), 0);
    const newCumulativeBilled = existingCumulativeBilled + approvedAmt;

    const nextBillIndex = existingBills.length + 1;
    const billNo = String(nextBillIndex).padStart(2, '0');
    const billCode = isFinalBill ? `FINAL-BILL` : `RA-${billNo}`;

    const tdsRate = parseFloat(tds_pct !== undefined ? tds_pct : 1.0);
    const tdsAmount = Math.round(approvedAmt * (tdsRate / 100));

    // Calculate past unreleased retention
    const pastRetentionTotal = existingBills.reduce((sum, b) => sum + (b.retention_amount || 0), 0);
    const pastRetentionReleased = existingBills.reduce((sum, b) => sum + (b.retention_released || 0), 0);
    const pastUnreleasedRetention = Math.max(0, pastRetentionTotal - pastRetentionReleased);

    const materialDeduction = parseFloat(req.body.material_deduction_amount) || 0;
    const materialParticular = req.body.material_deduction_particular || '';
    const advanceRecovery = parseFloat(req.body.advance_recovery_amount) || 0;
    const retentionReleaseMode = req.body.retention_release_mode || '100_percent_handover'; // '100_percent_handover' | '50_50_dlp_split'
    const dlpMonths = parseInt(req.body.dlp_months, 10) || 12;

    let retRate = 0;
    let retentionAmount = 0;
    let retentionReleased = 0;
    let dlpRecordId = null;
    let netPayable = 0;

    if (isFinalBill) {
      retRate = 0;
      retentionAmount = 0;
      if (retentionReleaseMode === '50_50_dlp_split') {
        const handoverRelease = Math.round(pastUnreleasedRetention * 0.5);
        const dlpRetained = pastUnreleasedRetention - handoverRelease;
        retentionReleased = handoverRelease;
        netPayable = approvedAmt - tdsAmount - materialDeduction - advanceRecovery + retentionReleased;

        if (dlpRetained > 0) {
          const dlpStartDate = new Date().toISOString().split('T')[0];
          const dlpEndDateObj = new Date();
          dlpEndDateObj.setMonth(dlpEndDateObj.getMonth() + dlpMonths);
          const dlpEndDate = dlpEndDateObj.toISOString().split('T')[0];

          const dlpEntry = {
            id: nextId('dlp_records', 'DLP'),
            work_order_id: wo.id,
            contractor_id: wo.contractor_id,
            firm_name: wo.firm_name,
            project_name: project ? project.name : '',
            site_name: wo.site_name,
            dlp_months: dlpMonths,
            start_date: dlpStartDate,
            end_date: dlpEndDate,
            retention_held: dlpRetained,
            status: 'Active_Warranty',
            released_amount: 0,
            released_at: null,
            created_at: new Date().toISOString()
          };
          db.dlp_records.push(dlpEntry);
          dlpRecordId = dlpEntry.id;
        }
      } else {
        // 100% Instant Handover clearance
        retentionReleased = pastUnreleasedRetention;
        netPayable = approvedAmt - tdsAmount - materialDeduction - advanceRecovery + retentionReleased;
      }
    } else {
      retRate = parseFloat(retention_pct !== undefined ? retention_pct : 0.0);
      retentionAmount = Math.round(approvedAmt * (retRate / 100));
      retentionReleased = 0;
      netPayable = approvedAmt - tdsAmount - retentionAmount - materialDeduction - advanceRecovery;
    }

    let balanceOutstanding = 0;
    if (isFinalBill) {
      balanceOutstanding = 0;
      wo.status = 'Completed';
      wo.final_actual_amount = newCumulativeBilled;
      wo.final_reconciled_at = new Date().toISOString();
    } else {
      balanceOutstanding = Math.max(0, (wo.quotation_total || wo.grand_total) - newCumulativeBilled);
    }

    generatedBill = {
      id: nextId('running_bills', 'RB'),
      bill_no: billNo,
      bill_code: billCode,
      is_final_bill: isFinalBill,
      contractor_bill_no: (contractorMs && contractorMs.physical_bill_no) || (engMs && engMs.physical_bill_no) || `${billCode}`,
      approval_id: approval.id,
      work_order_id: wo.id,
      contractor_id: wo.contractor_id,
      date: new Date().toISOString().split('T')[0],
      particular: wo.firm_name || (contractorMs ? contractorMs.submitter_name : 'Contractor'),
      basic_amount: approvedAmt,
      gst_amount: 0,
      total_bill_amount: approvedAmt,
      cumulative_total_bill: newCumulativeBilled,
      tds_pct: tdsRate,
      tds_amount: tdsAmount,
      retention_pct: retRate,
      retention_amount: retentionAmount,
      retention_released: retentionReleased,
      material_deduction: materialDeduction,
      material_deduction_particular: materialParticular,
      advance_recovery: advanceRecovery,
      retention_release_mode: isFinalBill ? retentionReleaseMode : 'standard',
      dlp_record_id: dlpRecordId,
      net_payable: netPayable,
      paid_amount: 0,
      balance_outstanding: balanceOutstanding,
      status: 'Generated',
      remarks: isFinalBill
        ? `Final Bill - Actual Executed: ₹${newCumulativeBilled.toLocaleString('en-IN')}. Retention: ₹${retentionReleased.toLocaleString('en-IN')} released (${retentionReleaseMode === '50_50_dlp_split' ? `50% on Handover, 50% held for ${dlpMonths}M DLP` : '100% Cleared'}). Material Ded: -₹${materialDeduction.toLocaleString('en-IN')}, Adv Rec: -₹${advanceRecovery.toLocaleString('en-IN')}.`
        : (remarks || `Auto-generated ${billCode} bill. Basic: ₹${approvedAmt.toLocaleString('en-IN')}, Material Ded: -₹${materialDeduction.toLocaleString('en-IN')}, Adv Rec: -₹${advanceRecovery.toLocaleString('en-IN')}`),
      generated_at: new Date().toISOString()
    };

    db.running_bills.push(generatedBill);
  }

  saveDB();

  addAuditLog({
    userId: approved_by,
    userName: approver ? approver.name : 'Director / Accountant',
    role: 'Director / Accountant',
    action: status === 'Approved' ? `Approved Quantity (${decision.replace(/_/g, ' ')}) & Generated ${generatedBill ? generatedBill.bill_code : 'Bill'}` : `Approval Decision: ${decision.replace(/_/g, ' ')}`,
    entity: 'approvals',
    entityId: approval.id,
    details: status === 'Approved'
      ? `Approved quantity ${approvedQty} @ ₹${wo ? wo.rate : 0} = ₹${approvedAmt.toLocaleString('en-IN')}. Running Bill ${generatedBill.bill_code} generated (Net: ₹${generatedBill.net_payable.toLocaleString('en-IN')})`
      : `Decision: ${decision} with remarks: "${remarks || 'None'}"`,
    version: 'V3'
  });

  res.json({
    success: true,
    data: {
      approval,
      running_bill: generatedBill
    }
  });
});

module.exports = router;
