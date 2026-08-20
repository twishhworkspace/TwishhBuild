const express = require('express');
const router = express.Router();
const { db, saveDB, nextId, addAuditLog } = require('../../database/connection');

// Get all payments
router.get('/', (req, res) => {
  const enriched = db.payments.map(p => {
    const bill = db.running_bills.find(b => b.id === p.running_bill_id);
    const wo = bill ? db.work_orders.find(w => w.id === bill.work_order_id) : null;
    const project = wo ? db.projects.find(prj => prj.id === wo.project_id) : null;
    const contractor = wo ? db.users.find(u => u.id === wo.contractor_id) : null;

    return {
      ...p,
      bill_code: bill ? bill.bill_code : '',
      bill_no: bill ? bill.bill_no : '',
      bill_basic_amount: bill ? bill.basic_amount : 0,
      work_order_number: wo ? wo.wo_number : '',
      project_name: project ? project.name : '',
      contractor_name: contractor ? contractor.name : '',
      contractor_firm: contractor ? contractor.firm_name : (wo ? wo.firm_name : '')
    };
  });

  res.json({ success: true, data: enriched });
});

// Release payment (Full or Partial)
router.post('/', (req, res) => {
  const {
    running_bill_id,
    amount,
    payment_date,
    payment_mode,
    cheque_utr_no,
    bank_name,
    reference_no,
    remarks,
    created_by
  } = req.body;

  const bill = db.running_bills.find(b => b.id === running_bill_id);
  if (!bill) return res.status(404).json({ success: false, message: 'Running bill not found' });

  const operator = db.users.find(u => u.id === created_by);

  const payAmt = parseFloat(amount) || 0;
  if (payAmt <= 0) {
    return res.status(400).json({ success: false, message: 'Payment amount must be greater than zero' });
  }

  const existingPayments = db.payments.filter(p => p.running_bill_id === bill.id);
  const previousPaid = existingPayments.reduce((sum, p) => sum + p.amount, 0);
  const newTotalPaid = previousPaid + payAmt;

  const voucherNo = `VCH-${new Date().getFullYear()}-${String(db.payments.length + 1).padStart(3, '0')}`;

  const payment = {
    id: nextId('payments', 'PAY'),
    running_bill_id: bill.id,
    voucher_no: voucherNo,
    cheque_utr_no: cheque_utr_no || `CHQ-${Math.floor(100000 + Math.random() * 900000)}`,
    amount: payAmt,
    tds_deducted: bill.tds_amount || 0,
    payment_date: payment_date || new Date().toISOString().split('T')[0],
    payment_mode: payment_mode || 'Cheque',
    bank_name: bank_name || 'HDFC Bank Ltd (Current A/c 502000123456)',
    reference_no: reference_no || `${cheque_utr_no || 'UTR'} / CLEARED`,
    remarks: remarks || `Payment for Bill ${bill.bill_code}`,
    created_by: created_by || 'DIRECTOR',
    created_at: new Date().toISOString()
  };

  db.payments.push(payment);

  bill.paid_amount = newTotalPaid;
  if (newTotalPaid >= bill.net_payable) {
    bill.status = 'Paid';
  } else {
    bill.status = 'Partially_Paid';
  }

  saveDB();

  addAuditLog({
    userId: created_by,
    userName: operator ? operator.name : 'Director / Accountant',
    role: 'Director / Accountant',
    action: `Released Payment (${bill.status.replace(/_/g, ' ')})`,
    entity: 'payments',
    entityId: payment.id,
    details: `Released payment of ₹${payAmt.toLocaleString('en-IN')} via ${payment.payment_mode} (${payment.cheque_utr_no}) for Bill ${bill.bill_code} (Voucher: ${voucherNo})`,
    version: 'V4'
  });

  res.json({
    success: true,
    data: {
      payment,
      running_bill: bill
    }
  });
});

module.exports = router;
