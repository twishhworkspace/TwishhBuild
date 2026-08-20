const express = require('express');
const router = express.Router();
const { db, saveDB, nextId, addAuditLog } = require('../../database/connection');

// Get all projects with financial aggregations
router.get('/', (req, res) => {
  const { userId, roleCode, firm_id, firmId } = req.query;
  const targetFirmId = firm_id || firmId;
  let projects = [...db.projects];

  if (targetFirmId && targetFirmId !== 'all') {
    projects = projects.filter(p => p.firm_id === targetFirmId || (!p.firm_id && db.firms?.find(f => f.is_default)?.id === targetFirmId));
  }

  if (roleCode === 'engineer' && userId) {
    projects = projects.filter(p => p.assigned_engineers && p.assigned_engineers.includes(userId));
  } else if (roleCode === 'contractor' && userId) {
    projects = projects.filter(p => p.assigned_contractors && p.assigned_contractors.includes(userId));
  }

  const enriched = projects.map(p => {
    const wos = db.work_orders.filter(w => w.project_id === p.id);
    const bills = db.running_bills.filter(b => wos.some(w => w.id === b.work_order_id));
    const totalBilled = bills.reduce((sum, b) => sum + (b.total_bill_amount || 0), 0);
    const totalPaid = bills.reduce((sum, b) => sum + (b.paid_amount || 0), 0);

    const firm = (db.firms || []).find(f => f.id === p.firm_id) || (db.firms || []).find(f => f.is_default) || (db.firms || [])[0];
    return {
      ...p,
      firm_id: p.firm_id || (firm ? firm.id : null),
      developer_name: firm ? firm.name : (p.developer_name || 'TWISHHBUILD DEVELOPERS'),
      firm_gst: firm ? firm.gst_no : '',
      firm_address: firm ? firm.address : p.address,
      firm_email: firm ? firm.email : p.email,
      firm_phone: firm ? firm.phone : p.mobile,
      firm_bank_name: firm ? firm.bank_name : 'HDFC Bank Ltd',
      firm_bank_account_no: firm ? firm.bank_account_no : '502000123456',
      firm_bank_ifsc: firm ? firm.bank_ifsc : 'HDFC0001234',
      work_orders_count: wos.length,
      total_billed: totalBilled,
      total_paid: totalPaid,
      balance_budget: p.budget - totalBilled
    };
  });

  res.json({ success: true, data: enriched });
});

// Get single project details with engineers, contractors & work orders
router.get('/:id', (req, res) => {
  const project = db.projects.find(p => p.id === req.params.id);
  if (!project) return res.status(404).json({ success: false, message: 'Project not found' });

  const firm = (db.firms || []).find(f => f.id === project.firm_id) || (db.firms || []).find(f => f.is_default) || (db.firms || [])[0];

  const workOrders = db.work_orders.filter(w => w.project_id === project.id).map(wo => {
    const contractor = db.users.find(u => u.id === wo.contractor_id);
    const engineer = db.users.find(u => u.id === wo.engineer_id);
    const bills = db.running_bills.filter(b => b.work_order_id === wo.id);
    const totalBilled = bills.reduce((sum, b) => sum + (b.total_bill_amount || 0), 0);
    const totalPaid = bills.reduce((sum, b) => sum + (b.paid_amount || 0), 0);

    return {
      ...wo,
      contractor_name: contractor ? contractor.name : 'Unassigned',
      contractor_firm: contractor ? contractor.firm_name : wo.firm_name,
      engineer_name: engineer ? engineer.name : 'Unassigned',
      total_billed: totalBilled,
      total_paid: totalPaid,
      balance_outstanding: wo.grand_total - totalPaid
    };
  });

  const engineers = db.users.filter(u => project.assigned_engineers && project.assigned_engineers.includes(u.id));
  const contractors = db.users.filter(u => project.assigned_contractors && project.assigned_contractors.includes(u.id));

  res.json({
    success: true,
    data: {
      ...project,
      firm_id: project.firm_id || (firm ? firm.id : null),
      developer_name: firm ? firm.name : (project.developer_name || 'TWISHHBUILD DEVELOPERS'),
      firm_gst: firm ? firm.gst_no : '',
      firm_address: firm ? firm.address : project.address,
      firm_email: firm ? firm.email : project.email,
      firm_phone: firm ? firm.phone : project.mobile,
      firm_bank_name: firm ? firm.bank_name : 'HDFC Bank Ltd',
      firm_bank_account_no: firm ? firm.bank_account_no : '502000123456',
      firm_bank_ifsc: firm ? firm.bank_ifsc : 'HDFC0001234',
      engineers,
      contractors,
      work_orders: workOrders
    }
  });
});

// Create project
router.post('/', (req, res) => {
  const { name, code, firm_id, developer_name, client_name, location, address, mobile, email, budget, start_date, end_date, assigned_engineers, assigned_contractors } = req.body;
  if (!name) {
    return res.status(400).json({ success: false, message: 'Project name is required' });
  }

  // Resolve owning firm / company
  const firm = (db.firms || []).find(f => f.id === firm_id) || (db.firms || []).find(f => f.is_default) || (db.firms || [])[0];

  const newProject = {
    id: nextId('projects', 'PRJ'),
    code: code || `PRJ-${Date.now().toString().slice(-6)}`,
    name,
    firm_id: firm ? firm.id : (firm_id || null),
    developer_name: firm ? firm.name : (developer_name || 'TWISHHBUILD DEVELOPERS'),
    client_name: client_name || 'Client',
    location: location || '',
    address: address || (firm ? firm.address : location) || '',
    mobile: mobile || (firm ? firm.phone : '') || '',
    email: email || (firm ? firm.email : '') || '',
    budget: parseFloat(budget) || 0,
    start_date: start_date || new Date().toISOString().split('T')[0],
    end_date: end_date || '',
    status: 'Active',
    assigned_engineers: Array.isArray(assigned_engineers) ? assigned_engineers : assigned_engineers ? [assigned_engineers] : [],
    assigned_contractors: Array.isArray(assigned_contractors) ? assigned_contractors : assigned_contractors ? [assigned_contractors] : [],
    progress_pct: 0,
    created_at: new Date().toISOString()
  };

  db.projects.push(newProject);
  saveDB();

  addAuditLog({
    userId: req.body.operator_id || 'ADMIN',
    userName: req.body.operator_name || 'Administrator',
    role: 'Admin',
    action: 'Created Project',
    entity: 'projects',
    entityId: newProject.id,
    details: `Created Project "${newProject.name}" (Budget: ₹${newProject.budget.toLocaleString('en-IN')})`
  });

  res.json({ success: true, data: newProject });
});

module.exports = router;
