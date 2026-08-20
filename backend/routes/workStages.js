const express = require('express');
const router = express.Router();
const { db, saveDB, nextId, addAuditLog } = require('../../database/connection');

// Get all work stages (optionally filtered by work order)
router.get('/', (req, res) => {
  const { workOrderId, status } = req.query;
  let list = db.work_stages || [];

  if (workOrderId) list = list.filter(s => s.work_order_id === workOrderId);
  if (status) list = list.filter(s => s.status === status);

  const enriched = list.map(stg => {
    const wo = db.work_orders.find(w => w.id === stg.work_order_id);
    const project = wo ? db.projects.find(p => p.id === wo.project_id) : null;
    const contractor = wo ? db.users.find(u => u.id === wo.contractor_id) : null;
    const engineer = wo ? db.users.find(u => u.id === wo.engineer_id) : null;

    const claimed = stg.contractor_claimed_pct || 0;
    const verified = stg.engineer_verified_pct || 0;
    const variance = claimed - verified;

    return {
      ...stg,
      work_order_number: wo ? wo.wo_number : '',
      work_type: wo ? wo.work_type : '',
      project_name: project ? project.name : '',
      contractor_name: contractor ? contractor.name : '',
      contractor_firm: contractor ? contractor.firm_name : (wo ? wo.firm_name : ''),
      engineer_name: engineer ? engineer.name : '',
      progress_variance_pct: variance,
      is_variance: Math.abs(variance) > 0.01
    };
  });

  res.json({ success: true, data: enriched });
});

// Contractor Updates Work Stage Claimed Percentage
router.post('/update-claim', (req, res) => {
  const { stage_id, contractor_id, claimed_pct, notes } = req.body;

  if (!stage_id || claimed_pct === undefined) {
    return res.status(400).json({ success: false, message: 'Stage ID and claimed percentage are required' });
  }

  const stage = (db.work_stages || []).find(s => s.id === stage_id);
  if (!stage) {
    return res.status(404).json({ success: false, message: 'Work stage not found' });
  }

  const parsedClaimed = Math.min(100, Math.max(0, parseFloat(claimed_pct) || 0));
  const contractor = db.users.find(u => u.id === contractor_id);
  const wo = db.work_orders.find(w => w.id === stage.work_order_id);

  stage.contractor_claimed_pct = parsedClaimed;
  stage.contractor_notes = notes || stage.contractor_notes || '';
  stage.contractor_updated_at = new Date().toISOString();
  stage.status = parsedClaimed === 100 ? 'Claimed 100% (Awaiting Verification)' : 'In Progress (Awaiting Verification)';

  saveDB();

  addAuditLog({
    userId: contractor_id || 'contractor',
    userName: contractor ? contractor.name : 'Contractor',
    role: 'Contractor',
    action: `Updated Work Stage Progress to ${parsedClaimed}%`,
    entity: 'work_stages',
    entityId: stage.id,
    details: `Contractor updated stage "${stage.stage_name}" for WO ${wo ? wo.wo_number : ''} to ${parsedClaimed}% claimed. Notes: ${notes || 'None'}`,
    version: 'V1'
  });

  res.json({ success: true, message: `Work stage progress updated to ${parsedClaimed}% successfully!`, data: stage });
});

// Site Engineer Verifies Stage Percentage on Site
router.post('/verify-stage', (req, res) => {
  const { stage_id, verified_by, verified_pct, remarks, is_milestone_passed } = req.body;

  if (!stage_id || verified_pct === undefined) {
    return res.status(400).json({ success: false, message: 'Stage ID and verified percentage are required' });
  }

  const stage = (db.work_stages || []).find(s => s.id === stage_id);
  if (!stage) {
    return res.status(404).json({ success: false, message: 'Work stage not found' });
  }

  const parsedVerified = Math.min(100, Math.max(0, parseFloat(verified_pct) || 0));
  const engineer = db.users.find(u => u.id === verified_by);
  const wo = db.work_orders.find(w => w.id === stage.work_order_id);

  const claimed = stage.contractor_claimed_pct || 0;
  const variance = claimed - parsedVerified;

  stage.engineer_verified_pct = parsedVerified;
  stage.engineer_notes = remarks || stage.engineer_notes || '';
  stage.engineer_verified_by = verified_by;
  stage.engineer_verified_name = engineer ? engineer.name : 'Site Engineer';
  stage.engineer_verified_at = new Date().toISOString();
  stage.is_milestone_passed = is_milestone_passed !== undefined ? !!is_milestone_passed : true;
  stage.status = parsedVerified === 100 ? 'Verified 100% Completed' : `Verified (${parsedVerified}%)`;

  saveDB();

  addAuditLog({
    userId: verified_by || 'engineer',
    userName: engineer ? engineer.name : 'Site Engineer',
    role: 'Engineer',
    action: `Physically Verified Work Stage at ${parsedVerified}%`,
    entity: 'work_stages',
    entityId: stage.id,
    details: `Site Engineer verified stage "${stage.stage_name}" for WO ${wo ? wo.wo_number : ''} at ${parsedVerified}% (Contractor Claim: ${claimed}%, Variance: ${variance > 0 ? '+' : ''}${variance}%). Remarks: ${remarks || 'None'}`,
    version: 'V2'
  });

  res.json({
    success: true,
    message: `Physical stage verification recorded: ${parsedVerified}% verified on site!`,
    data: stage
  });
});

// Create a new work stage for a work order
router.post('/', (req, res) => {
  const { work_order_id, stage_name, stage_number, weightage_pct, description } = req.body;

  if (!work_order_id || !stage_name) {
    return res.status(400).json({ success: false, message: 'Work Order ID and stage name are required' });
  }

  const newStage = {
    id: nextId('work_stages', 'STG'),
    work_order_id,
    stage_number: stage_number || (db.work_stages.filter(s => s.work_order_id === work_order_id).length + 1),
    stage_name,
    weightage_pct: parseFloat(weightage_pct) || 25,
    description: description || '',
    contractor_claimed_pct: 0,
    engineer_verified_pct: 0,
    status: 'Not Started',
    contractor_notes: '',
    engineer_notes: '',
    created_at: new Date().toISOString()
  };

  db.work_stages.push(newStage);
  saveDB();

  res.json({ success: true, data: newStage });
});

module.exports = router;
