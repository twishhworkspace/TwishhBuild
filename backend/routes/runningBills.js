const express = require('express');
const router = express.Router();
const { db, saveDB, nextId, addAuditLog } = require('../../database/connection');

// Get all running bills
router.get('/', (req, res) => {
  const { workOrderId, contractorId, status, firm_id, firmId } = req.query;
  const targetFirmId = firm_id || firmId;
  let bills = [...db.running_bills];

  if (targetFirmId && targetFirmId !== 'all') {
    const firmProjects = db.projects.filter(p => p.firm_id === targetFirmId || (!p.firm_id && db.firms?.find(f => f.is_default)?.id === targetFirmId)).map(p => p.id);
    const firmWos = db.work_orders.filter(w => firmProjects.includes(w.project_id)).map(w => w.id);
    bills = bills.filter(b => firmWos.includes(b.work_order_id));
  }

  if (workOrderId) bills = bills.filter(b => b.work_order_id === workOrderId);
  if (contractorId) bills = bills.filter(b => b.contractor_id === contractorId);
  if (status) bills = bills.filter(b => b.status === status);

  const enriched = bills.map(b => {
    const wo = db.work_orders.find(w => w.id === b.work_order_id);
    const project = wo ? db.projects.find(p => p.id === wo.project_id) : null;
    const contractor = db.users.find(u => u.id === b.contractor_id);
    const payments = db.payments.filter(p => p.running_bill_id === b.id);

    return {
      ...b,
      work_order_number: wo ? wo.wo_number : '',
      work_type: wo ? wo.work_type : '',
      site_name: wo ? wo.site_name : '',
      project_name: project ? project.name : '',
      developer_name: project ? project.developer_name : 'TWISHHBUILD DEVELOPERS',
      contractor_name: contractor ? contractor.name : 'Contractor',
      contractor_firm: contractor ? contractor.firm_name : b.particular,
      payments
    };
  });

  res.json({ success: true, data: enriched });
});

// Get Cumulative Ledger Sheet
router.get('/ledger/:workOrderId', (req, res) => {
  const wo = db.work_orders.find(w => w.id === req.params.workOrderId);
  if (!wo) return res.status(404).json({ success: false, message: 'Work Order not found' });

  const project = db.projects.find(p => p.id === wo.project_id);
  const contractor = db.users.find(u => u.id === wo.contractor_id);
  const bills = db.running_bills.filter(b => b.work_order_id === wo.id);
  const payments = db.payments.filter(p => bills.some(b => b.id === p.running_bill_id));

  let cumulativeBillTotal = 0;
  let quotationTotal = wo.quotation_total || wo.grand_total;
  let runningBalance = quotationTotal;

  const ledgerRows = [];

  bills.forEach((bill) => {
    cumulativeBillTotal += bill.basic_amount;
    const billPayments = payments.filter(p => p.running_bill_id === bill.id);
    const totalPaidOnBill = billPayments.reduce((s, p) => s + p.amount, 0);

    ledgerRows.push({
      sr_no: ledgerRows.length + 1,
      date: bill.date,
      particular: bill.particular || (contractor ? contractor.firm_name : 'Contractor'),
      basic: bill.basic_amount,
      gst: bill.gst_amount || 0,
      total: bill.total_bill_amount,
      total_bill: cumulativeBillTotal,
      bill_no: bill.bill_no,
      cheque_no: billPayments.length > 0 ? billPayments[0].cheque_utr_no : '-',
      cheque_amount: totalPaidOnBill > 0 ? totalPaidOnBill : 0,
      tds: bill.tds_amount,
      retention: bill.retention_amount || 0,
      retention_pct: bill.retention_pct || 0,
      retention_released: bill.retention_released || 0,
      material_deduction: bill.material_deduction || 0,
      material_deduction_particular: bill.material_deduction_particular || '',
      advance_recovery: bill.advance_recovery || 0,
      net_payable: bill.net_payable,
      is_final_bill: bill.is_final_bill || false,
      g_total: (bill.tds_amount || 0) + (bill.retention_amount || 0) + (bill.material_deduction || 0) + (bill.advance_recovery || 0) + totalPaidOnBill,
      balance: bill.balance_outstanding,
      status: bill.status,
      remarks: bill.remarks || ''
    });
  });

  const totalRetentionAccumulated = bills.reduce((s, b) => s + (b.retention_amount || 0), 0);
  const totalRetentionReleased = bills.reduce((s, b) => s + (b.retention_released || 0), 0);
  const netRetentionWithheld = Math.max(0, totalRetentionAccumulated - totalRetentionReleased);

  const firm = project && project.firm_id ? (db.firms || []).find(f => f.id === project.firm_id) : ((db.firms || []).find(f => f.is_default) || (db.firms || [])[0]);

  res.json({
    success: true,
    data: {
      header: {
        firm_id: firm ? firm.id : null,
        developer_name: firm ? firm.name : (project ? project.developer_name : 'TWISHHBUILD DEVELOPERS'),
        legal_name: firm ? firm.legal_name : (firm ? firm.name : 'TWISHHBUILD DEVELOPERS'),
        address: firm ? firm.address : (project ? project.address : 'Horizon Towers'),
        mobile: firm ? firm.phone : (project ? project.mobile : '+91 98220 12345'),
        email: firm ? firm.email : (project ? project.email : 'info@twishhbuild.com'),
        gst_no: firm ? firm.gst_no : '',
        pan_no: firm ? firm.pan_no : '',
        bank_name: firm ? firm.bank_name : 'HDFC Bank Ltd',
        bank_account_no: firm ? firm.bank_account_no : '502000123456',
        bank_ifsc: firm ? firm.bank_ifsc : 'HDFC0001234',
        firm_name: wo.firm_name,
        site_name: wo.site_name,
        work_order_number: wo.wo_number,
        quotation_total: quotationTotal,
        gst_amount: (wo.grand_total - quotationTotal),
        grand_total: wo.grand_total
      },
      rows: ledgerRows,
      summary: {
        total_quotation: quotationTotal,
        total_billed: cumulativeBillTotal,
        total_tds_deducted: bills.reduce((s, b) => s + (b.tds_amount || 0), 0),
        total_retention_withheld: netRetentionWithheld,
        total_retention_released: totalRetentionReleased,
        total_material_deductions: bills.reduce((s, b) => s + (b.material_deduction || 0), 0),
        total_advance_recovered: bills.reduce((s, b) => s + (b.advance_recovery || 0), 0),
        total_paid: bills.reduce((s, b) => s + (b.paid_amount || 0), 0),
        current_balance: runningBalance - cumulativeBillTotal
      }
    }
  });
});

// 1-Click Excel / CSV Export for Cumulative Ledger Sheet (Tally / ERP Compatible)
router.get('/ledger/:workOrderId/export-csv', (req, res) => {
  const wo = db.work_orders.find(w => w.id === req.params.workOrderId);
  if (!wo) return res.status(404).json({ success: false, message: 'Work order not found' });

  const project = db.projects.find(p => p.id === wo.project_id);
  const bills = db.running_bills.filter(b => b.work_order_id === wo.id);
  const payments = db.payments || [];

  let cumulativeBilled = 0;

  // Build CSV content
  let csv = [];
  csv.push(`"DEVELOPER","${project ? project.developer_name : 'TWISHHBUILD DEVELOPERS'}"`);
  csv.push(`"FIRM NAME","${wo.firm_name}"`);
  csv.push(`"WORK ORDER NO","${wo.wo_number}"`);
  csv.push(`"SITE / SCOPE","${wo.site_name} - ${wo.work_type}"`);
  csv.push(`"QUOTATION BASELINE","INR ${wo.quotation_total.toLocaleString('en-IN')}"`);
  csv.push('');
  csv.push('"Sr No","Date","Particular","Basic (INR)","Gst","Total Bill (INR)","Cumulative Billed (INR)","TDS 1% (INR)","Retention (INR)","Material Deduction (INR)","Advance Recovery (INR)","Net Payable (INR)","Cheque / UTR","Paid Amount (INR)","Balance Outstanding (INR)","Status","Remarks"');

  bills.forEach((b, idx) => {
    cumulativeBilled += b.basic_amount;
    const bPays = payments.filter(p => p.running_bill_id === b.id);
    const paidAmt = bPays.reduce((s, p) => s + p.amount, 0);
    const chqNo = bPays.length > 0 ? bPays.map(p => p.cheque_utr_no).join('; ') : '-';

    const row = [
      idx + 1,
      `"${b.date}"`,
      `"${(b.particular || wo.firm_name).replace(/"/g, '""')}"`,
      b.basic_amount,
      b.gst_amount || 0,
      b.total_bill_amount || b.basic_amount,
      cumulativeBilled,
      b.tds_amount || 0,
      b.retention_amount || 0,
      b.material_deduction || 0,
      b.advance_recovery || 0,
      b.net_payable,
      `"${chqNo}"`,
      paidAmt,
      b.balance_outstanding,
      `"${b.status}"`,
      `"${(b.remarks || '').replace(/"/g, '""')}"`
    ];
    csv.push(row.join(','));
  });

  const totalBilled = cumulativeBilled;
  const totalTds = bills.reduce((s, b) => s + (b.tds_amount || 0), 0);
  const totalRet = bills.reduce((s, b) => s + (b.retention_amount || 0), 0);
  const totalMat = bills.reduce((s, b) => s + (b.material_deduction || 0), 0);
  const totalAdv = bills.reduce((s, b) => s + (b.advance_recovery || 0), 0);
  const totalPaid = bills.reduce((s, b) => s + (b.paid_amount || 0), 0);
  const finalBalance = Math.max(0, wo.quotation_total - totalBilled);

  csv.push('');
  csv.push(`"TOTALS","","","${totalBilled}","0","${totalBilled}","${totalBilled}","${totalTds}","${totalRet}","${totalMat}","${totalAdv}","","","${totalPaid}","${finalBalance}","",""`);

  const csvString = csv.join('\r\n');
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename=Cumulative_Ledger_${wo.wo_number}.csv`);
  res.send(csvString);
});

// List Defect Liability Period (DLP) records
router.get('/dlp/records', (req, res) => {
  const list = db.dlp_records || [];
  res.json({ success: true, data: list });
});

// Release post-DLP retention money (2nd stage release)
router.post('/dlp/:id/release', (req, res) => {
  const { released_by, payment_mode, bank_name, cheque_utr_no, remarks } = req.body;
  const dlp = (db.dlp_records || []).find(d => d.id === req.params.id);
  if (!dlp) return res.status(404).json({ success: false, message: 'DLP record not found' });
  if (dlp.status === 'Released') return res.status(400).json({ success: false, message: 'DLP retention already released' });

  const releaseVoucherNo = `DLP-VCH-${new Date().getFullYear()}-${String((db.payments || []).length + 1).padStart(3, '0')}`;
  const releaseAmount = dlp.retention_held;

  dlp.status = 'Released';
  dlp.released_amount = releaseAmount;
  dlp.released_at = new Date().toISOString();
  dlp.release_voucher_no = releaseVoucherNo;
  dlp.release_remarks = remarks || 'Post-DLP retention released upon successful warranty completion.';

  // Create payment voucher
  const payment = {
    id: nextId('payments', 'PAY'),
    voucher_no: releaseVoucherNo,
    running_bill_id: `DLP-${dlp.id}`,
    work_order_id: dlp.work_order_id,
    contractor_id: dlp.contractor_id,
    amount: releaseAmount,
    payment_mode: payment_mode || 'Bank Transfer / RTGS',
    bank_name: bank_name || 'HDFC Bank Ltd',
    cheque_utr_no: cheque_utr_no || `DLP-UTR-${Date.now()}`,
    payment_date: new Date().toISOString().split('T')[0],
    created_by: released_by || 'DIRECTOR',
    remarks: `Post-DLP 2nd Stage Retention Release for ${dlp.firm_name}. Warranty completed.`,
    created_at: new Date().toISOString()
  };

  db.payments.push(payment);
  saveDB();

  addAuditLog({
    userId: released_by || 'DIRECTOR',
    userName: 'Director / Accountant',
    role: 'Director / Accountant',
    action: 'Released Post-DLP Retention',
    entity: 'dlp_records',
    entityId: dlp.id,
    details: `Released second-stage retention of ₹${releaseAmount.toLocaleString('en-IN')} for ${dlp.firm_name} upon warranty completion. Voucher: ${releaseVoucherNo}`,
    version: 'V1'
  });

  res.json({
    success: true,
    message: `Post-DLP retention of ₹${releaseAmount.toLocaleString('en-IN')} successfully released under voucher ${releaseVoucherNo}!`,
    data: { dlp, payment }
  });
});

module.exports = router;
