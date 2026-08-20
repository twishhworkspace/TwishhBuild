const express = require('express');
const router = express.Router();
const { db, saveDB, nextId, addAuditLog } = require('../../database/connection');

// Get all work orders
router.get('/', (req, res) => {
  const { projectId, contractorId, engineerId, status, firm_id, firmId } = req.query;
  const targetFirmId = firm_id || firmId;
  let list = [...db.work_orders];

  if (targetFirmId && targetFirmId !== 'all') {
    const firmProjectIds = db.projects.filter(p => p.firm_id === targetFirmId || (!p.firm_id && db.firms?.find(f => f.is_default)?.id === targetFirmId)).map(p => p.id);
    list = list.filter(w => firmProjectIds.includes(w.project_id));
  }

  if (projectId) list = list.filter(w => w.project_id === projectId);
  if (contractorId) list = list.filter(w => w.contractor_id === contractorId);
  if (engineerId) list = list.filter(w => w.engineer_id === engineerId);
  if (status) list = list.filter(w => w.status === status);

  const enriched = list.map(wo => {
    const project = db.projects.find(p => p.id === wo.project_id);
    const contractor = db.users.find(u => u.id === wo.contractor_id);
    const engineer = db.users.find(u => u.id === wo.engineer_id);
    const items = db.work_order_items.filter(i => i.work_order_id === wo.id);
    const bills = db.running_bills.filter(b => b.work_order_id === wo.id);
    const measurements = db.measurements.filter(m => m.work_order_id === wo.id);

    const totalBilled = bills.reduce((sum, b) => sum + (b.total_bill_amount || 0), 0);
    const totalPaid = bills.reduce((sum, b) => sum + (b.paid_amount || 0), 0);

    return {
      ...wo,
      project_name: project ? project.name : 'Unknown',
      developer_name: project ? project.developer_name : 'TWISHHBUILD DEVELOPERS',
      project_location: project ? project.location : '',
      contractor_name: contractor ? contractor.name : 'Unassigned',
      contractor_firm: contractor ? contractor.firm_name : wo.firm_name,
      contractor_gst: contractor ? contractor.gst_no : wo.gst_no,
      engineer_name: engineer ? engineer.name : 'Unassigned',
      items_count: items.length,
      bills_count: bills.length,
      measurements_count: measurements.length,
      total_billed: totalBilled,
      total_paid: totalPaid,
      balance_outstanding: wo.grand_total - totalPaid
    };
  });

  res.json({ success: true, data: enriched });
});

// Get single work order with items and ledger data
router.get('/:id', (req, res) => {
  const wo = db.work_orders.find(w => w.id === req.params.id);
  if (!wo) return res.status(404).json({ success: false, message: 'Work order not found' });

  const project = db.projects.find(p => p.id === wo.project_id);
  const contractor = db.users.find(u => u.id === wo.contractor_id);
  const engineer = db.users.find(u => u.id === wo.engineer_id);
  const items = db.work_order_items.filter(i => i.work_order_id === wo.id);
  const measurements = db.measurements.filter(m => m.work_order_id === wo.id);
  const bills = db.running_bills.filter(b => b.work_order_id === wo.id);
  const payments = db.payments.filter(p => bills.some(b => b.id === p.running_bill_id));

  res.json({
    success: true,
    data: {
      ...wo,
      project,
      contractor,
      engineer,
      items,
      measurements,
      bills,
      payments
    }
  });
});

// Create work order with itemized breakdown structure
router.post('/', (req, res) => {
  const {
    project_id,
    contractor_id,
    engineer_id,
    work_type,
    site_name,
    description,
    unit,
    rate,
    estimated_qty,
    gst_pct,
    start_date,
    end_date,
    items
  } = req.body;

  if (!project_id || !contractor_id || !work_type) {
    return res.status(400).json({ success: false, message: 'Project, contractor, and work type are required' });
  }

  const project = db.projects.find(p => p.id === project_id);
  const contractor = db.users.find(u => u.id === contractor_id);

  let quotationTotal = 0;
  if (items && items.length > 0) {
    quotationTotal = items.reduce((sum, it) => sum + (parseFloat(it.total_amount) || 0), 0);
  } else {
    quotationTotal = (parseFloat(estimated_qty) || 0) * (parseFloat(rate) || 0);
  }

  const gstRate = parseFloat(gst_pct) || 0;
  const grandTotal = quotationTotal + (quotationTotal * gstRate / 100);

  const newWO = {
    id: nextId('work_orders', 'WO'),
    wo_number: `WO-${new Date().getFullYear()}-${String(db.work_orders.length + 1).padStart(3, '0')}`,
    project_id,
    contractor_id,
    engineer_id: engineer_id || (project && project.assigned_engineers ? project.assigned_engineers[0] : null),
    firm_name: contractor ? contractor.firm_name || contractor.name : 'Contractor Firm',
    site_name: site_name || (project ? project.name : 'Main Site'),
    gst_no: contractor ? contractor.gst_no : '',
    work_type,
    description: description || '',
    unit: unit || 'Point/flat',
    rate: parseFloat(rate) || 0,
    estimated_qty: parseFloat(estimated_qty) || 0,
    quotation_total: quotationTotal,
    gst_pct: gstRate,
    grand_total: grandTotal,
    start_date: start_date || new Date().toISOString().split('T')[0],
    end_date: end_date || '',
    status: 'Active',
    created_at: new Date().toISOString()
  };

  db.work_orders.push(newWO);

  if (items && Array.isArray(items) && items.length > 0) {
    items.forEach((it, idx) => {
      const isHeader = !!it.is_header;
      const qty = parseFloat(it.quantity) || 0;
      const r = parseFloat(it.rate) || 0;
      const total = isHeader ? 0 : (qty * r);

      db.work_order_items.push({
        id: nextId('work_order_items', 'WOI'),
        work_order_id: newWO.id,
        sr_no: idx + 1,
        particular: it.particular || `Item ${idx + 1}`,
        unit_type: it.unit_type || newWO.unit,
        quantity: qty,
        rate: r,
        total_amount: total,
        is_header: isHeader
      });
    });
  } else {
    db.work_order_items.push({
      id: nextId('work_order_items', 'WOI'),
      work_order_id: newWO.id,
      sr_no: 1,
      particular: newWO.work_type,
      unit_type: newWO.unit,
      quantity: newWO.estimated_qty,
      rate: newWO.rate,
      total_amount: newWO.quotation_total,
      is_header: false
    });
  }

  if (project) {
    if (!project.assigned_contractors.includes(contractor_id)) {
      project.assigned_contractors.push(contractor_id);
    }
    if (newWO.engineer_id && !project.assigned_engineers.includes(newWO.engineer_id)) {
      project.assigned_engineers.push(newWO.engineer_id);
    }
  }

  saveDB();

  addAuditLog({
    userId: req.body.operator_id || 'ADMIN',
    userName: req.body.operator_name || 'Administrator',
    role: 'Admin',
    action: 'Created Work Order',
    entity: 'work_orders',
    entityId: newWO.id,
    details: `Created Work Order ${newWO.wo_number} for ${newWO.firm_name} (Total: ₹${newWO.grand_total.toLocaleString('en-IN')})`
  });

  res.json({ success: true, data: newWO });
});

// Contractor Submits Initial Quotation / Bid
router.post('/quotation', (req, res) => {
  const {
    project_id,
    contractor_id,
    work_type,
    site_name,
    description,
    unit,
    rate,
    estimated_qty,
    quotation_amount,
    gst_pct,
    stages,
    items
  } = req.body;

  if (!project_id || !contractor_id || !work_type) {
    return res.status(400).json({ success: false, message: 'Project, contractor, and work type are required' });
  }

  const project = db.projects.find(p => p.id === project_id);
  const contractor = db.users.find(u => u.id === contractor_id);

  let basicQuotationTotal = parseFloat(quotation_amount) || 0;
  if (basicQuotationTotal === 0 && items && items.length > 0) {
    basicQuotationTotal = items.reduce((sum, it) => sum + (parseFloat(it.total_amount) || (parseFloat(it.quantity) * parseFloat(it.rate)) || 0), 0);
  }
  if (basicQuotationTotal === 0) {
    basicQuotationTotal = (parseFloat(estimated_qty) || 1) * (parseFloat(rate) || 0);
  }

  const gstRate = parseFloat(gst_pct) || 0;
  const grandTotal = basicQuotationTotal + (basicQuotationTotal * gstRate / 100);

  const newWO = {
    id: nextId('work_orders', 'WO'),
    wo_number: `QUOT-${new Date().getFullYear()}-${String(db.work_orders.length + 1).padStart(3, '0')}`,
    project_id,
    contractor_id,
    engineer_id: project && project.assigned_engineers ? project.assigned_engineers[0] : null,
    firm_name: contractor ? contractor.firm_name || contractor.name : 'Contractor Firm',
    site_name: site_name || (project ? project.name : 'Main Site'),
    gst_no: contractor ? contractor.gst_no : '',
    work_type,
    description: description || 'Initial contractor quotation submission',
    unit: unit || 'sqm',
    rate: parseFloat(rate) || 0,
    estimated_qty: parseFloat(estimated_qty) || 0,
    quotation_total: basicQuotationTotal,
    gst_pct: gstRate,
    grand_total: grandTotal,
    start_date: new Date().toISOString().split('T')[0],
    end_date: '',
    status: 'Pending_Approval',
    quotation_status: 'Pending_Approval',
    submitted_by_contractor: true,
    created_at: new Date().toISOString()
  };

  db.work_orders.push(newWO);

  // Add initial work stages if provided by contractor
  if (stages && Array.isArray(stages) && stages.length > 0) {
    stages.forEach((st, idx) => {
      db.work_stages.push({
        id: nextId('work_stages', 'STG'),
        work_order_id: newWO.id,
        stage_number: idx + 1,
        stage_name: st.stage_name || `Stage ${idx + 1}`,
        weightage_pct: parseFloat(st.weightage_pct) || (100 / stages.length),
        description: st.description || '',
        contractor_claimed_pct: 0,
        engineer_verified_pct: 0,
        status: 'Not Started',
        contractor_notes: '',
        engineer_notes: '',
        created_at: new Date().toISOString()
      });
    });
  } else {
    // Default 4 standard execution stages
    const defaultStages = [
      { name: 'Surface Preparation, Marking & Base Clearing', pct: 25 },
      { name: 'Core Structural / Material Execution (Stage 1)', pct: 35 },
      { name: 'Secondary Layer & Joint Finishing (Stage 2)', pct: 25 },
      { name: 'Final Testing, Quality Inspection & Handover', pct: 15 }
    ];
    defaultStages.forEach((st, idx) => {
      db.work_stages.push({
        id: nextId('work_stages', 'STG'),
        work_order_id: newWO.id,
        stage_number: idx + 1,
        stage_name: `${work_type} - ${st.name}`,
        weightage_pct: st.pct,
        description: `Standard execution stage for ${work_type}`,
        contractor_claimed_pct: 0,
        engineer_verified_pct: 0,
        status: 'Not Started',
        contractor_notes: '',
        engineer_notes: '',
        created_at: new Date().toISOString()
      });
    });
  }

  saveDB();

  addAuditLog({
    userId: contractor_id,
    userName: contractor ? contractor.name : 'Contractor',
    role: 'Contractor',
    action: 'Uploaded Initial Quotation',
    entity: 'work_orders',
    entityId: newWO.id,
    details: `Contractor submitted quotation ${newWO.wo_number} for ${newWO.work_type} (Basic Quotation: ₹${basicQuotationTotal.toLocaleString('en-IN')})`,
    version: 'V1'
  });

  res.json({
    success: true,
    message: `Initial quotation of ₹${basicQuotationTotal.toLocaleString('en-IN')} submitted successfully! Awaiting Admin / Director approval.`,
    data: newWO
  });
});

// Edit existing Quotation or Work Order
router.put('/:id', (req, res) => {
  const wo = db.work_orders.find(w => w.id === req.params.id);
  if (!wo) return res.status(404).json({ success: false, message: 'Work order or quotation not found' });

  const {
    work_type,
    site_name,
    description,
    unit,
    rate,
    estimated_qty,
    quotation_amount,
    gst_pct,
    engineer_id,
    stages
  } = req.body;

  if (work_type) wo.work_type = work_type;
  if (site_name) wo.site_name = site_name;
  if (description !== undefined) wo.description = description;
  if (unit) wo.unit = unit;
  if (rate !== undefined) wo.rate = parseFloat(rate) || 0;
  if (estimated_qty !== undefined) wo.estimated_qty = parseFloat(estimated_qty) || 0;
  if (engineer_id) wo.engineer_id = engineer_id;

  let basicQuotationTotal = parseFloat(quotation_amount);
  if (isNaN(basicQuotationTotal) || basicQuotationTotal === 0) {
    if (wo.rate > 0 && wo.estimated_qty > 0) {
      basicQuotationTotal = wo.rate * wo.estimated_qty;
    } else {
      basicQuotationTotal = wo.quotation_total;
    }
  }

  wo.quotation_total = basicQuotationTotal;
  if (gst_pct !== undefined) wo.gst_pct = parseFloat(gst_pct) || 0;
  wo.grand_total = wo.quotation_total + (wo.quotation_total * (wo.gst_pct || 0) / 100);

  // Update stages if provided
  if (stages && Array.isArray(stages) && stages.length > 0) {
    // Remove existing stages
    db.work_stages = db.work_stages.filter(s => s.work_order_id !== wo.id);
    // Add new configured stages
    stages.forEach((st, idx) => {
      db.work_stages.push({
        id: nextId('work_stages', 'STG'),
        work_order_id: wo.id,
        stage_number: idx + 1,
        stage_name: st.stage_name || `Stage ${idx + 1}`,
        weightage_pct: parseFloat(st.weightage_pct) || (100 / stages.length),
        description: st.description || '',
        contractor_claimed_pct: 0,
        engineer_verified_pct: 0,
        status: 'Not Started',
        contractor_notes: '',
        engineer_notes: '',
        created_at: new Date().toISOString()
      });
    });
  }

  saveDB();

  addAuditLog({
    userId: req.body.updated_by || 'ADMIN',
    userName: req.body.updated_by_name || 'Director / Admin',
    role: 'Director / Admin',
    action: 'Updated Quotation / Work Order',
    entity: 'work_orders',
    entityId: wo.id,
    details: `Updated quotation ${wo.wo_number} for ${wo.firm_name}. Basic: ₹${wo.quotation_total.toLocaleString('en-IN')}`,
    version: 'V1'
  });

  res.json({ success: true, message: 'Quotation updated successfully!', data: wo });
});

// Admin or Director Approves Quotation & Converts it into Active Work Order
router.post(['/:id/approve-quotation', '/:id/convert-to-work-order'], (req, res) => {
  const {
    approved_by,
    engineer_id,
    work_type,
    site_name,
    description,
    unit,
    rate,
    estimated_qty,
    quotation_amount,
    gst_pct,
    stages,
    remarks
  } = req.body;

  const wo = db.work_orders.find(w => w.id === req.params.id);
  if (!wo) return res.status(404).json({ success: false, message: 'Work order quotation not found' });

  const approver = db.users.find(u => u.id === approved_by);
  const project = db.projects.find(p => p.id === wo.project_id);

  // Apply any agreed edits made by Director / Admin during conversion
  if (work_type) wo.work_type = work_type;
  if (site_name) wo.site_name = site_name;
  if (description !== undefined) wo.description = description;
  if (unit) wo.unit = unit;
  if (rate !== undefined && parseFloat(rate) > 0) wo.rate = parseFloat(rate);
  if (estimated_qty !== undefined && parseFloat(estimated_qty) > 0) wo.estimated_qty = parseFloat(estimated_qty);

  let basicQuotationTotal = parseFloat(quotation_amount);
  if (isNaN(basicQuotationTotal) || basicQuotationTotal === 0) {
    if (wo.rate > 0 && wo.estimated_qty > 0) {
      basicQuotationTotal = wo.rate * wo.estimated_qty;
    } else {
      basicQuotationTotal = wo.quotation_total;
    }
  }

  wo.quotation_total = basicQuotationTotal;
  if (gst_pct !== undefined) wo.gst_pct = parseFloat(gst_pct) || 0;
  wo.grand_total = wo.quotation_total + (wo.quotation_total * (wo.gst_pct || 0) / 100);

  if (engineer_id) wo.engineer_id = engineer_id;

  // Convert Quotation into Active Work Order
  wo.status = 'Active';
  wo.quotation_status = 'Approved';
  if (wo.wo_number.startsWith('QUOT-')) {
    wo.wo_number = wo.wo_number.replace('QUOT-', 'WO-');
  }
  wo.approved_by = approved_by;
  wo.approved_at = new Date().toISOString();
  wo.converted_to_wo_at = new Date().toISOString();

  // Update or replace execution stages if edited during approval
  if (stages && Array.isArray(stages) && stages.length > 0) {
    db.work_stages = db.work_stages.filter(s => s.work_order_id !== wo.id);
    stages.forEach((st, idx) => {
      db.work_stages.push({
        id: nextId('work_stages', 'STG'),
        work_order_id: wo.id,
        stage_number: idx + 1,
        stage_name: st.stage_name || `Stage ${idx + 1}`,
        weightage_pct: parseFloat(st.weightage_pct) || (100 / stages.length),
        description: st.description || '',
        contractor_claimed_pct: 0,
        engineer_verified_pct: 0,
        status: 'Not Started',
        contractor_notes: '',
        engineer_notes: '',
        created_at: new Date().toISOString()
      });
    });
  }

  if (project) {
    if (!project.assigned_contractors.includes(wo.contractor_id)) {
      project.assigned_contractors.push(wo.contractor_id);
    }
    if (wo.engineer_id && !project.assigned_engineers.includes(wo.engineer_id)) {
      project.assigned_engineers.push(wo.engineer_id);
    }
  }

  saveDB();

  addAuditLog({
    userId: approved_by || 'DIRECTOR',
    userName: approver ? approver.name : 'Director / Admin',
    role: approver ? approver.role_name : 'Director / Accountant',
    action: 'Approved & Converted Quotation to Work Order',
    entity: 'work_orders',
    entityId: wo.id,
    details: `Converted quotation to Work Order ${wo.wo_number} for contractor ${wo.firm_name}. Final agreed contract baseline: ₹${wo.quotation_total.toLocaleString('en-IN')}. Remarks: ${remarks || 'Approved & Converted'}`,
    version: 'V1'
  });

  res.json({
    success: true,
    message: `Quotation approved and successfully converted into Work Order ${wo.wo_number} for ${wo.firm_name}! Baseline contract value locked at ₹${wo.quotation_total.toLocaleString('en-IN')}.`,
    data: wo
  });
});

// Admin or Director Rejects Contractor Quotation
router.post('/:id/reject-quotation', (req, res) => {
  const { rejected_by, remarks } = req.body;
  const wo = db.work_orders.find(w => w.id === req.params.id);

  if (!wo) return res.status(404).json({ success: false, message: 'Work order quotation not found' });

  const approver = db.users.find(u => u.id === rejected_by);

  wo.status = 'Rejected';
  wo.quotation_status = 'Rejected';
  wo.rejection_remarks = remarks || 'Quotation rejected by management';
  wo.rejected_at = new Date().toISOString();

  saveDB();

  addAuditLog({
    userId: rejected_by || 'DIRECTOR',
    userName: approver ? approver.name : 'Director / Admin',
    role: approver ? approver.role : 'Director',
    action: 'Rejected Contractor Quotation',
    entity: 'work_orders',
    entityId: wo.id,
    details: `Rejected quotation ${wo.wo_number} for ${wo.firm_name}. Reason: ${remarks || 'Rates not matching project budget'}`,
    version: 'V1'
  });

  res.json({
    success: true,
    message: `Quotation ${wo.wo_number} has been rejected.`,
    data: wo
  });
});

module.exports = router;
