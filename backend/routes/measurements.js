const express = require('express');
const router = express.Router();
const { db, saveDB, nextId, addAuditLog } = require('../../database/connection');

// Get all measurements
router.get('/', (req, res) => {
  const { workOrderId, status, submittedBy, versionType, firm_id, firmId } = req.query;
  const targetFirmId = firm_id || firmId;
  let list = [...db.measurements];

  if (targetFirmId && targetFirmId !== 'all') {
    const firmProjects = db.projects.filter(p => p.firm_id === targetFirmId || (!p.firm_id && db.firms?.find(f => f.is_default)?.id === targetFirmId)).map(p => p.id);
    const firmWos = db.work_orders.filter(w => firmProjects.includes(w.project_id)).map(w => w.id);
    list = list.filter(m => firmWos.includes(m.work_order_id));
  }

  if (workOrderId) list = list.filter(m => m.work_order_id === workOrderId);
  if (status) list = list.filter(m => m.status === status);
  if (submittedBy) list = list.filter(m => m.submitted_by === submittedBy);
  if (versionType) list = list.filter(m => m.version_type === versionType);

  const enriched = list.map(m => {
    const wo = db.work_orders.find(w => w.id === m.work_order_id);
    const project = wo ? db.projects.find(p => p.id === wo.project_id) : null;
    const submitter = db.users.find(u => u.id === m.submitted_by);
    const items = db.measurement_items.filter(i => i.measurement_id === m.id);
    const attachments = db.measurement_attachments.filter(a => a.measurement_id === m.id);
    const engineerVerification = db.measurements.find(em => em.parent_measurement_id === m.id && em.version_type === 'Engineer');

    return {
      ...m,
      work_order_number: wo ? wo.wo_number : '',
      work_type: wo ? wo.work_type : '',
      project_name: project ? project.name : '',
      firm_name: wo ? wo.firm_name : '',
      submitter_name: submitter ? submitter.name : m.submitter_name,
      items_count: items.length,
      attachments_count: attachments.length,
      items,
      attachments,
      engineer_verification_id: engineerVerification ? engineerVerification.id : null,
      engineer_verified_quantity: engineerVerification ? engineerVerification.total_quantity : null,
      engineer_verified_amount: engineerVerification ? engineerVerification.total_amount : null
    };
  });

  res.json({ success: true, data: enriched });
});

// Get single measurement details
router.get('/:id', (req, res) => {
  const m = db.measurements.find(item => item.id === req.params.id);
  if (!m) return res.status(404).json({ success: false, message: 'Measurement not found' });

  const wo = db.work_orders.find(w => w.id === m.work_order_id);
  const project = wo ? db.projects.find(p => p.id === wo.project_id) : null;
  const items = db.measurement_items.filter(i => i.measurement_id === m.id);
  const attachments = db.measurement_attachments.filter(a => a.measurement_id === m.id);
  const submitter = db.users.find(u => u.id === m.submitted_by);

  let engineerVerification = null;
  let contractorOriginal = null;

  if (m.version_type === 'Contractor') {
    engineerVerification = db.measurements.find(em => em.parent_measurement_id === m.id);
  } else if (m.version_type === 'Engineer' && m.parent_measurement_id) {
    contractorOriginal = db.measurements.find(cm => cm.id === m.parent_measurement_id);
  }

  res.json({
    success: true,
    data: {
      ...m,
      work_order: wo,
      project,
      submitter,
      items,
      attachments,
      engineer_verification: engineerVerification,
      contractor_original: contractorOriginal
    }
  });
});

// Contractor Submits Physical Bill & Measurement (V1)
router.post('/', (req, res) => {
  const {
    work_order_id,
    submitted_by,
    is_draft,
    physical_bill_no,
    physical_bill_date,
    physical_bill_amount,
    remarks,
    items,
    attachments
  } = req.body;

  if (!work_order_id || !submitted_by) {
    return res.status(400).json({ success: false, message: 'Work Order and submitter are required' });
  }

  const wo = db.work_orders.find(w => w.id === work_order_id);
  if (!wo) return res.status(404).json({ success: false, message: 'Work Order not found' });

  const submitter = db.users.find(u => u.id === submitted_by);

  let totalQty = 0;
  let totalAmount = 0;
  const parsedItems = Array.isArray(items) ? items : [];

  parsedItems.forEach(it => {
    const nos = parseFloat(it.nos) || 1;
    const l = parseFloat(it.length) || 0;
    const b = parseFloat(it.breadth) || 0;
    const d = parseFloat(it.depth_height) || 0;
    const format = it.dimension_format || '3D';
    
    let qty = parseFloat(it.quantity) || 0;
    if (format === '3D' && l > 0 && b > 0 && d > 0) {
      qty = nos * l * b * d;
    } else if (format === '2D' && l > 0 && b > 0) {
      qty = nos * l * b;
    } else if (format === '1D' && l > 0) {
      qty = nos * l;
    } else if (format === 'Count' && nos > 0) {
      qty = nos * (parseFloat(it.multiplier) || 1);
    } else if (format === 'Direct_Area' || format === 'Direct_Qty') {
      qty = parseFloat(it.quantity) || 0;
    } else if (!qty && it.quantity) {
      qty = parseFloat(it.quantity);
    }

    const rate = parseFloat(it.rate) || wo.rate || 0;
    const amt = qty * rate;

    totalQty += qty;
    totalAmount += amt;
  });

  // Use entered physical bill amount if provided, else calculated total
  const claimedBillAmount = physical_bill_amount ? parseFloat(physical_bill_amount) : totalAmount;

  const status = is_draft ? 'Draft' : 'Submitted';
  const newMeasurement = {
    id: nextId('measurements', 'MS'),
    mb_number: `MB-${new Date().getFullYear()}-${String(db.measurements.length + 1).padStart(3, '0')}`,
    physical_bill_no: physical_bill_no || `RA-BILL-${String(db.measurements.length + 1).padStart(2, '0')}`,
    physical_bill_date: physical_bill_date || new Date().toISOString().split('T')[0],
    physical_bill_amount: claimedBillAmount,
    work_order_id,
    submitted_by,
    submitter_name: submitter ? submitter.name : 'Contractor',
    version_type: 'Contractor',
    version: 'V1',
    status,
    parent_measurement_id: null,
    total_quantity: totalQty,
    agreed_rate: wo.rate,
    total_amount: claimedBillAmount,
    remarks: remarks || '',
    submitted_at: new Date().toISOString(),
    created_at: new Date().toISOString()
  };

  db.measurements.push(newMeasurement);

  parsedItems.forEach(it => {
    const nos = parseFloat(it.nos) || 1;
    const l = parseFloat(it.length) || 0;
    const b = parseFloat(it.breadth) || 0;
    const d = parseFloat(it.depth_height) || 0;
    const format = it.dimension_format || '3D';
    const unit = it.unit || wo.unit || 'cum';

    let qty = parseFloat(it.quantity) || 0;
    if (format === '3D' && l > 0 && b > 0 && d > 0) qty = nos * l * b * d;
    else if (format === '2D' && l > 0 && b > 0) qty = nos * l * b;
    else if (format === '1D' && l > 0) qty = nos * l;
    else if (format === 'Count') qty = nos * (parseFloat(it.multiplier) || 1);
    else if (format === 'Direct_Area' || format === 'Direct_Qty') qty = parseFloat(it.quantity) || 0;

    const rate = parseFloat(it.rate) || wo.rate || 0;

    db.measurement_items.push({
      id: nextId('measurement_items', 'MSI'),
      measurement_id: newMeasurement.id,
      wo_item_id: it.wo_item_id || null,
      particular: it.particular || 'Measurement Item',
      dimension_format: format,
      unit: unit,
      nos,
      length: l,
      breadth: b,
      depth_height: d,
      quantity: qty,
      rate,
      amount: qty * rate,
      remarks: it.remarks || ''
    });
  });

  if (attachments && Array.isArray(attachments)) {
    attachments.forEach(att => {
      db.measurement_attachments.push({
        id: nextId('measurement_attachments', 'ATT'),
        measurement_id: newMeasurement.id,
        file_name: att.file_name || 'site_photo.jpg',
        file_url: att.file_url || 'https://images.unsplash.com/photo-1541888946425-d0fbb18f15f6?w=800',
        file_type: att.file_type || 'image/jpeg',
        file_size: att.file_size || '1.5 MB',
        uploaded_at: new Date().toISOString()
      });
    });
  }

  saveDB();

  addAuditLog({
    userId: submitted_by,
    userName: submitter ? submitter.name : 'Contractor',
    role: 'Contractor',
    action: is_draft ? 'Saved Measurement Draft' : 'Submitted Measurement (V1)',
    entity: 'measurements',
    entityId: newMeasurement.id,
    details: `Submitted MB Book entry ${newMeasurement.mb_number} for WO ${wo.wo_number}. Total Qty: ${totalQty}, Amount: ₹${totalAmount.toLocaleString('en-IN')}`,
    version: 'V1'
  });

  res.json({ success: true, data: newMeasurement });
});

// Site Engineer Verifies Measurement (V2 - Creates separate record)
router.post('/:id/verify', (req, res) => {
  const contractorMeasurementId = req.params.id;
  const { verified_by, remarks, items, attachments } = req.body;

  const contractorMs = db.measurements.find(m => m.id === contractorMeasurementId);
  if (!contractorMs) {
    return res.status(404).json({ success: false, message: 'Contractor measurement not found' });
  }
  const wo = db.work_orders.find(w => w.id === contractorMs.work_order_id);
  const engineer = db.users.find(u => u.id === verified_by);
  const contractorItems = db.measurement_items.filter(i => i.measurement_id === contractorMs.id);

  let verifiedQty = 0;
  let verifiedAmount = 0;
  const parsedItems = Array.isArray(items) ? items : [];

  parsedItems.forEach((it, idx) => {
    const nos = parseFloat(it.nos) || 1;
    const l = parseFloat(it.length) || 0;
    const b = parseFloat(it.breadth) || 0;
    const d = parseFloat(it.depth_height) || 0;
    const format = it.dimension_format || '2D';

    let qty = parseFloat(it.quantity) || 0;
    if (format === '3D' && l > 0 && b > 0 && d > 0) qty = nos * l * b * d;
    else if (format === '2D' && l > 0 && b > 0) qty = nos * l * b;
    else if (format === '1D' && l > 0) qty = nos * l;
    else if (format === 'Count') qty = nos * (parseFloat(it.multiplier) || 1);
    else if (format === 'Direct_Area' || format === 'Direct_Qty') qty = parseFloat(it.quantity) || 0;

    const matchedContractorItem = contractorItems[idx] || contractorItems.find(c => c.particular === it.particular);
    const rate = parseFloat(it.rate) || (matchedContractorItem ? matchedContractorItem.rate : (wo ? wo.rate : 0));
    const amt = qty * rate;

    verifiedQty += qty;
    verifiedAmount += amt;
  });

  const engineerMs = {
    id: nextId('measurements', 'MS'),
    mb_number: `${contractorMs.mb_number}-ENG`,
    physical_bill_no: contractorMs.physical_bill_no || 'RA-BILL',
    work_order_id: contractorMs.work_order_id,
    submitted_by: verified_by,
    submitter_name: engineer ? engineer.name : 'Site Engineer',
    version_type: 'Engineer',
    version: 'V2',
    status: 'Submitted',
    parent_measurement_id: contractorMs.id,
    total_quantity: verifiedQty,
    agreed_rate: wo ? wo.rate : 0,
    total_amount: verifiedAmount,
    remarks: remarks || 'Physical verification conducted on site.',
    submitted_at: new Date().toISOString(),
    created_at: new Date().toISOString()
  };

  db.measurements.push(engineerMs);
  contractorMs.status = 'Verified';

  parsedItems.forEach((it, idx) => {
    const nos = parseFloat(it.nos) || 1;
    const l = parseFloat(it.length) || 0;
    const b = parseFloat(it.breadth) || 0;
    const d = parseFloat(it.depth_height) || 0;
    const format = it.dimension_format || '2D';
    const unit = it.unit || wo.unit || 'sqm';

    let qty = parseFloat(it.quantity) || 0;
    if (format === '3D' && l > 0 && b > 0 && d > 0) qty = nos * l * b * d;
    else if (format === '2D' && l > 0 && b > 0) qty = nos * l * b;
    else if (format === '1D' && l > 0) qty = nos * l;
    else if (format === 'Count') qty = nos * (parseFloat(it.multiplier) || 1);
    else if (format === 'Direct_Area' || format === 'Direct_Qty') qty = parseFloat(it.quantity) || 0;

    const matchedContractorItem = contractorItems[idx] || contractorItems.find(c => c.particular === it.particular);
    const rate = parseFloat(it.rate) || (matchedContractorItem ? matchedContractorItem.rate : (wo ? wo.rate : 0));

    db.measurement_items.push({
      id: nextId('measurement_items', 'MSI'),
      measurement_id: engineerMs.id,
      wo_item_id: it.wo_item_id || null,
      particular: it.particular || 'Verified Item',
      dimension_format: format,
      unit: unit,
      nos,
      length: l,
      breadth: b,
      depth_height: d,
      quantity: qty,
      rate,
      amount: qty * rate,
      remarks: it.remarks || ''
    });
  });

  if (attachments && Array.isArray(attachments)) {
    attachments.forEach(att => {
      db.measurement_attachments.push({
        id: nextId('measurement_attachments', 'ATT'),
        measurement_id: engineerMs.id,
        file_name: att.file_name || 'engineer_verification_photo.jpg',
        file_url: att.file_url || 'https://images.unsplash.com/photo-1581094794329-c8112a89af12?w=800',
        file_type: att.file_type || 'image/jpeg',
        file_size: att.file_size || '2.2 MB',
        uploaded_at: new Date().toISOString()
      });
    });
  }

  saveDB();

  const diffQty = contractorMs.total_quantity - verifiedQty;
  const diffAmt = contractorMs.total_amount - verifiedAmount;

  addAuditLog({
    userId: verified_by,
    userName: engineer ? engineer.name : 'Site Engineer',
    role: 'Engineer',
    action: 'Verified Measurement & Submitted for Approval (V2)',
    entity: 'measurements',
    entityId: engineerMs.id,
    details: `Physical on-site verification. Contractor: ${contractorMs.total_quantity} vs Engineer: ${verifiedQty} (Difference: ${diffQty >= 0 ? '+' : ''}${diffQty}, Amount Variance: ₹${diffAmt.toLocaleString('en-IN')})`,
    version: 'V2'
  });

  res.json({
    success: true,
    data: {
      contractor_measurement: contractorMs,
      engineer_measurement: engineerMs,
      difference: {
        contractor_quantity: contractorMs.total_quantity,
        engineer_quantity: verifiedQty,
        quantity_diff: diffQty,
        contractor_amount: contractorMs.total_amount,
        engineer_amount: verifiedAmount,
        amount_diff: diffAmt
      }
    }
  });
});

// Comparison & Difference Report API
router.get('/compare/:id', (req, res) => {
  const measurementId = req.params.id;
  let contractorMs = null;
  let engineerMs = null;

  const ms = db.measurements.find(m => m.id === measurementId);
  if (!ms) return res.status(404).json({ success: false, message: 'Measurement not found' });

  if (ms.version_type === 'Contractor') {
    contractorMs = ms;
    engineerMs = db.measurements.find(m => m.parent_measurement_id === ms.id && m.version_type === 'Engineer');
  } else {
    engineerMs = ms;
    contractorMs = db.measurements.find(m => m.id === ms.parent_measurement_id);
  }

  if (!contractorMs) {
    return res.status(400).json({ success: false, message: 'Contractor measurement record missing' });
  }

  const wo = db.work_orders.find(w => w.id === contractorMs.work_order_id);
  const project = wo ? db.projects.find(p => p.id === wo.project_id) : null;
  const contractorUser = db.users.find(u => u.id === contractorMs.submitted_by);
  const engineerUser = engineerMs ? db.users.find(u => u.id === engineerMs.submitted_by) : null;

  const contractorItems = db.measurement_items.filter(i => i.measurement_id === contractorMs.id);
  const engineerItems = engineerMs ? db.measurement_items.filter(i => i.measurement_id === engineerMs.id) : [];

  const contractorAtts = db.measurement_attachments.filter(a => a.measurement_id === contractorMs.id);
  const engineerAtts = engineerMs ? db.measurement_attachments.filter(a => a.measurement_id === engineerMs.id) : [];

  const itemComparisons = [];
  const maxItems = Math.max(contractorItems.length, engineerItems.length);

  for (let i = 0; i < maxItems; i++) {
    const cItem = contractorItems[i] || null;
    const eItem = engineerItems[i] || null;

    const cQty = cItem ? cItem.quantity : 0;
    const eQty = eItem ? eItem.quantity : 0;
    const rate = (cItem && cItem.rate) || (eItem && eItem.rate) || (wo ? wo.rate : 0);
    const cAmt = cItem ? (cItem.amount || (cQty * rate)) : 0;
    const eAmt = eItem ? (eItem.amount || (eQty * rate)) : 0;
    const cFormat = cItem ? (cItem.dimension_format || '3D') : '3D';
    const eFormat = eItem ? (eItem.dimension_format || '3D') : '3D';
    const unit = (cItem && cItem.unit) || (eItem && eItem.unit) || (wo ? wo.unit : 'cum');

    function formatDim(item, fmt) {
      if (!item) return '-';
      const nos = item.nos ? `${item.nos} × ` : '';
      if (fmt === '3D' && item.length) return `${nos}${item.length} × ${item.breadth} × ${item.depth_height || 1}`;
      if (fmt === '2D' && item.length) return `${nos}${item.length} × ${item.breadth}`;
      if (fmt === '1D' && item.length) return `${nos}${item.length} rmt`;
      if (fmt === 'Direct_Area') return `Direct Area: ${item.quantity} ${item.unit || unit}`;
      if (fmt === 'Direct_Qty' || fmt === 'Count') return `Direct Qty: ${item.nos || item.quantity} ${item.unit || 'Nos'}`;
      if (item.length) return `${nos}${item.length} × ${item.breadth || 1} × ${item.depth_height || 1}`;
      return `${item.quantity} ${item.unit || unit}`;
    }

    itemComparisons.push({
      item_index: i + 1,
      particular: (cItem && cItem.particular) || (eItem && eItem.particular) || `Item ${i + 1}`,
      dimension_format: cFormat,
      unit: unit,
      contractor: {
        format: cFormat,
        unit: (cItem && cItem.unit) || unit,
        nos: cItem ? cItem.nos : null,
        dimensions: formatDim(cItem, cFormat),
        quantity: cQty,
        rate: rate,
        amount: cAmt,
        remarks: cItem ? cItem.remarks : ''
      },
      engineer: {
        format: eFormat,
        unit: (eItem && eItem.unit) || unit,
        nos: eItem ? eItem.nos : null,
        dimensions: formatDim(eItem, eFormat),
        quantity: eQty,
        rate: rate,
        amount: eAmt,
        remarks: eItem ? eItem.remarks : ''
      },
      difference: {
        quantity: cQty - eQty,
        amount: cAmt - eAmt,
        is_variance: cQty !== eQty
      }
    });
  }

  const contractorTotalQty = contractorMs.total_quantity;
  const engineerTotalQty = engineerMs ? engineerMs.total_quantity : 0;
  const qtyDiff = contractorTotalQty - engineerTotalQty;

  const contractorTotalAmt = contractorMs.total_amount;
  const engineerTotalAmt = engineerMs ? engineerMs.total_amount : 0;
  const amtDiff = contractorTotalAmt - engineerTotalAmt;

  const variancePct = contractorTotalQty > 0 ? ((qtyDiff / contractorTotalQty) * 100).toFixed(2) : 0;

  res.json({
    success: true,
    data: {
      work_order: wo,
      project,
      contractor: {
        measurement: contractorMs,
        user: contractorUser,
        attachments: contractorAtts,
        quantity: contractorTotalQty,
        rate: contractorMs.agreed_rate || (wo ? wo.rate : 0),
        amount: contractorTotalAmt
      },
      engineer: {
        measurement: engineerMs,
        user: engineerUser,
        attachments: engineerAtts,
        quantity: engineerTotalQty,
        rate: (engineerMs && engineerMs.agreed_rate) || (wo ? wo.rate : 0),
        amount: engineerTotalAmt
      },
      difference: {
        quantity: qtyDiff,
        amount: amtDiff,
        variance_percentage: parseFloat(variancePct),
        contractor_claim_higher: qtyDiff > 0,
        engineer_claim_higher: qtyDiff < 0,
        is_exact_match: qtyDiff === 0
      },
      item_comparisons: itemComparisons
    }
  });
});

// 1-Click Measurement Book Excel / CSV Export
router.get('/:id/export-csv', (req, res) => {
  const m = db.measurements.find(item => item.id === req.params.id);
  if (!m) return res.status(404).json({ success: false, message: 'Measurement not found' });

  const wo = db.work_orders.find(w => w.id === m.work_order_id);
  const project = wo ? db.projects.find(p => p.id === wo.project_id) : null;
  const items = db.measurement_items.filter(i => i.measurement_id === m.id);
  const submitter = db.users.find(u => u.id === m.submitted_by);

  let csv = [];
  csv.push(`"PROJECT","${project ? project.name : 'Main Project'}"`);
  csv.push(`"CONTRACTOR FIRM","${wo ? wo.firm_name : 'Contractor'}"`);
  csv.push(`"WORK ORDER","${wo ? wo.wo_number : '-'}"`);
  csv.push(`"MB NUMBER","${m.mb_number}"`);
  csv.push(`"RECORD TYPE","${m.version_type} Entry (V${m.version_number})"`);
  csv.push(`"PHYSICAL BILL NO","${m.physical_bill_no || '-'}"`);
  csv.push(`"SUBMISSION DATE","${m.submitted_at ? m.submitted_at.split('T')[0] : ''}"`);
  csv.push('');
  csv.push('"Item No","Particular / Location","Format","Nos","Length (L)","Breadth (B)","Height (H)","Quantity","Unit","Remarks"');

  items.forEach((it, idx) => {
    const row = [
      idx + 1,
      `"${(it.particular || '').replace(/"/g, '""')}"`,
      `"${it.dimension_format || '3D'}"`,
      it.nos || 1,
      it.length || '-',
      it.breadth || '-',
      it.height || '-',
      it.quantity || 0,
      `"${it.unit || m.unit || ''}"`,
      `"${(it.notes || '').replace(/"/g, '""')}"`
    ];
    csv.push(row.join(','));
  });

  csv.push('');
  csv.push(`"TOTAL QUANTITY","","","","","","","${m.total_quantity}","${m.unit || ''}",""`);

  const csvString = csv.join('\r\n');
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename=Measurement_Book_${m.mb_number}.csv`);
  res.send(csvString);
});

module.exports = router;
