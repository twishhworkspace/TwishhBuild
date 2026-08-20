const express = require('express');
const router = express.Router();
const { db, saveDB, nextId, addAuditLog } = require('../../database/connection');

// Login endpoint - automatically authenticates and resolves user role & portal
router.post('/login', (req, res) => {
  const { email, username, password } = req.body || {};
  const rawIdentifier = (email || username || '').trim();
  const identifierLower = rawIdentifier.toLowerCase();

  if (!rawIdentifier) {
    return res.status(400).json({ success: false, message: 'Please enter your work email or username' });
  }

  // Alias lookup for quick shorthand (e.g. typing "master" or "admin")
  const aliasMap = {
    'master': 'twishhworkspace@gmail.com',
    'masteradmin': 'twishhworkspace@gmail.com',
    'twishh': 'twishhworkspace@gmail.com'
  };
  const resolvedEmail = aliasMap[identifierLower] || identifierLower;

  let user = db.users.find(u => 
    u.email.toLowerCase() === resolvedEmail ||
    u.name.toLowerCase() === identifierLower ||
    (u.phone && u.phone.replace(/\s+/g, '') === rawIdentifier.replace(/\s+/g, '')) ||
    u.id.toLowerCase() === identifierLower
  );

  // If user not found, return clean authentication error
  if (!user) {
    return res.status(401).json({ success: false, message: 'Invalid username/email or password' });
  }

  // Validate Password:
  // For Master Admin (twishhworkspace@gmail.com): must match 'jigar@123' or 'jigar@123.'
  // For other users: match user.password or 'password123'
  const isMaster = user.role_code === 'master_admin' || user.email === 'twishhworkspace@gmail.com';
  const isValidPassword = isMaster 
    ? (password === user.password || password === 'jigar@123' || password === 'jigar@123.')
    : (password === user.password || password === 'password123');

  if (!isValidPassword) {
    return res.status(401).json({ success: false, message: 'Invalid username/email or password' });
  }

  const role = db.roles.find(r => r.id === user.role_id || r.code === user.role_code) || { code: user.role_code, name: user.role_code === 'master_admin' ? 'Master Admin' : 'Company Admin' };
  const userFirm = (db.firms || []).find(f => f.id === user.firm_id) || (db.firms || [])[0];

  res.json({
    success: true,
    token: `jwt-auth-session-${user.id}-${Date.now()}`,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role_id: user.role_id,
      role_code: user.role_code,
      role_name: role.name,
      firm_id: user.firm_id || (userFirm ? userFirm.id : null),
      firm_name: user.firm_name || (userFirm ? userFirm.name : (isMaster ? 'Twishh Global Platform' : 'Workspace')),
      gst_no: user.gst_no || '',
      phone: user.phone || '',
      avatar: user.avatar || (isMaster ? '⚡' : '👨‍💼'),
      firms: db.firms || []
    }
  });
});

// Platform Superadmin Analytics Endpoint
router.get('/platform-analytics', (req, res) => {
  const firms = db.firms || [];
  const users = db.users || [];
  const projects = db.projects || [];
  const workOrders = db.work_orders || [];
  const measurements = db.measurements || [];
  const runningBills = db.running_bills || [];
  const payments = db.payments || [];

  const totalBilled = runningBills.reduce((sum, b) => sum + (parseFloat(b.total_passed_amount) || parseFloat(b.net_payable) || 0), 0);
  const totalPaid = payments.reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);

  const companiesList = firms.map(f => {
    const admin = users.find(u => u.firm_id === f.id && u.role_code === 'admin');
    const fUsers = users.filter(u => u.firm_id === f.id);
    const fProjects = projects.filter(p => p.firm_id === f.id);
    const fWorkOrders = workOrders.filter(w => {
      const p = projects.find(proj => proj.id === w.project_id);
      return p && p.firm_id === f.id;
    });
    return {
      ...f,
      admin_name: admin ? admin.name : 'Not Assigned',
      admin_email: admin ? admin.email : 'N/A',
      admin_phone: admin ? admin.phone : 'N/A',
      admin_id: admin ? admin.id : null,
      users_count: fUsers.length,
      projects_count: fProjects.length,
      work_orders_count: fWorkOrders.length,
      status: f.status || 'ACTIVE'
    };
  });

  const companyAdminsList = users
    .filter(u => u.role_code === 'admin')
    .map(u => {
      const f = firms.find(firm => firm.id === u.firm_id);
      return {
        id: u.id,
        name: u.name,
        email: u.email,
        phone: u.phone || '',
        firm_id: u.firm_id,
        firm_name: f ? f.name : (u.firm_name || 'Individual'),
        created_at: u.created_at,
        avatar: u.avatar || '👨‍💼',
        status: u.status || 'ACTIVE'
      };
    });

  res.json({
    success: true,
    data: {
      metrics: {
        total_companies: firms.length,
        total_users: users.length,
        total_company_admins: users.filter(u => u.role_code === 'admin').length,
        total_engineers: users.filter(u => u.role_code === 'engineer').length,
        total_directors: users.filter(u => u.role_code === 'director_accountant').length,
        total_contractors: users.filter(u => u.role_code === 'contractor').length,
        total_projects: projects.length,
        total_work_orders: workOrders.length,
        total_measurements: measurements.length,
        total_running_bills: runningBills.length,
        total_platform_billed: totalBilled,
        total_platform_paid: totalPaid
      },
      companies: companiesList,
      company_admins: companyAdminsList,
      recent_activity: (db.audit_logs || []).slice(-30).reverse()
    }
  });
});

// Master Admin: Reset Company Admin or User Credentials
router.post('/reset-company-admin-password', (req, res) => {
  const { user_id, new_password, operator_id, operator_name } = req.body || {};

  if (!user_id || !new_password) {
    return res.status(400).json({ success: false, message: 'User ID and new password are required' });
  }

  const user = db.users.find(u => u.id === user_id);
  if (!user) {
    return res.status(404).json({ success: false, message: 'User account not found' });
  }

  user.password = new_password;
  saveDB();

  addAuditLog({
    userId: operator_id || 'USR-001',
    userName: operator_name || 'Master Admin',
    role: 'Master Admin',
    action: 'Reset User Password',
    entity: 'users',
    entityId: user.id,
    details: `Master Admin reset password credentials for ${user.name} (${user.email} - ${user.firm_name || 'Individual'})`
  });

  res.json({
    success: true,
    message: `Password for ${user.name} (${user.email}) has been successfully updated!`
  });
});

// Master Admin: Toggle Company Workspace Status (Active / Suspended)
router.post('/toggle-company-status', (req, res) => {
  const { firm_id, status, operator_id, operator_name } = req.body || {};

  if (!firm_id) {
    return res.status(400).json({ success: false, message: 'Firm ID is required' });
  }

  const firm = (db.firms || []).find(f => f.id === firm_id);
  if (!firm) {
    return res.status(404).json({ success: false, message: 'Company workspace not found' });
  }

  firm.status = status || (firm.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED');
  saveDB();

  addAuditLog({
    userId: operator_id || 'USR-001',
    userName: operator_name || 'Master Admin',
    role: 'Master Admin',
    action: 'Updated Company Status',
    entity: 'firms',
    entityId: firm.id,
    details: `Master Admin updated workspace status of "${firm.name}" to ${firm.status}`
  });

  res.json({
    success: true,
    message: `Company "${firm.name}" status updated to ${firm.status}!`,
    status: firm.status
  });
});

// Register New Company & Provision Dedicated Admin Workspace
router.post('/register-company', (req, res) => {
  const { company_name, admin_name, email, password, phone, address, city, gst_no } = req.body || {};

  if (!company_name || !admin_name || !email || !password) {
    return res.status(400).json({ 
      success: false, 
      message: 'Company Name, Admin Name, Work Email, and Security Key/Password are required' 
    });
  }

  const emailLower = email.toLowerCase().trim();
  const existingUser = db.users.find(u => u.email.toLowerCase() === emailLower);
  if (existingUser) {
    return res.status(400).json({ 
      success: false, 
      message: `An account with email ${emailLower} already exists. Please log in or use another email.` 
    });
  }

  if (!db.firms) db.firms = [];

  // 1. Create Dedicated Company Entity
  const newFirm = {
    id: nextId('firms', 'FIRM'),
    name: company_name.trim(),
    legal_name: company_name.trim(),
    gst_no: gst_no || '',
    pan_no: '',
    address: address || 'Corporate Headquarters',
    city: city || 'Pune',
    state: 'Maharashtra',
    pincode: '',
    email: emailLower,
    phone: phone || '+91 98000 00000',
    bank_name: 'HDFC Bank Ltd',
    bank_account_no: '502000' + Math.floor(100000 + Math.random() * 900000),
    bank_ifsc: 'HDFC0001234',
    is_default: false,
    status: 'ACTIVE',
    created_at: new Date().toISOString()
  };
  db.firms.push(newFirm);

  // 2. Create Dedicated Company Administrator
  const adminRole = db.roles.find(r => r.code === 'admin') || { id: 'ROLE-ADMIN', code: 'admin', name: 'Company Admin' };
  const newUser = {
    id: nextId('users', 'USR'),
    role_id: adminRole.id,
    role_code: 'admin',
    firm_id: newFirm.id,
    name: admin_name.trim(),
    email: emailLower,
    password: password,
    phone: phone || '',
    firm_name: newFirm.name,
    gst_no: gst_no || '',
    avatar: '👨‍💼',
    status: 'ACTIVE',
    created_at: new Date().toISOString()
  };
  db.users.push(newUser);
  saveDB();

  addAuditLog({
    userId: newUser.id,
    userName: newUser.name,
    role: 'Admin',
    action: 'Registered Company Workspace',
    entity: 'firms',
    entityId: newFirm.id,
    details: `Registered company "${newFirm.name}" and provisioned Company Admin account for ${newUser.name} (${newUser.email})`
  });

  res.status(201).json({
    success: true,
    message: `Workspace for "${newFirm.name}" provisioned successfully!`,
    token: `jwt-auth-session-${newUser.id}-${Date.now()}`,
    user: {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      role_id: newUser.role_id,
      role_code: 'admin',
      role_name: 'Company Admin',
      firm_id: newFirm.id,
      firm_name: newFirm.name,
      phone: newUser.phone,
      avatar: newUser.avatar,
      firms: [newFirm]
    },
    firm: newFirm
  });
});

// List all users with optional role and firm filtering
router.get('/users', (req, res) => {
  const { role_code, firm_id } = req.query;
  let users = [...db.users];

  if (role_code) {
    users = users.filter(u => u.role_code === role_code);
  }
  if (firm_id && firm_id !== 'all') {
    users = users.filter(u => u.firm_id === firm_id || (!u.firm_id && db.firms?.find(f => f.is_default)?.id === firm_id));
  }

  // Enrich with firm info
  const enriched = users.map(u => {
    const f = (db.firms || []).find(frm => frm.id === u.firm_id) || (db.firms || []).find(frm => frm.name === u.firm_name);
    return {
      ...u,
      firm_id: u.firm_id || (f ? f.id : null),
      company_name: f ? f.name : (u.firm_name || (u.role_code === 'master_admin' ? 'Twishh Global Platform' : 'Individual'))
    };
  });

  res.json({ success: true, data: enriched });
});

// Create user (Site Engineer, Director/Accountant, Contractor)
router.post('/users', (req, res) => {
  const { name, email, password, role_code, phone, firm_id, firm_name, gst_no, avatar } = req.body;
  if (!name || !email || !role_code) {
    return res.status(400).json({ success: false, message: 'Name, email, and role are required' });
  }

  const role = db.roles.find(r => r.code === role_code) || db.roles[0];
  const targetFirm = (db.firms || []).find(f => f.id === firm_id) || (db.firms || [])[0];

  const resolvedFirmName = role_code === 'contractor' 
    ? (firm_name || (targetFirm ? targetFirm.name : 'Contractor Firm'))
    : (targetFirm ? targetFirm.name : (firm_name || ''));

  const newUser = {
    id: nextId('users', 'USR'),
    role_id: role.id,
    role_code: role.code,
    firm_id: targetFirm ? targetFirm.id : (firm_id || null),
    name,
    email,
    password: password || 'password123',
    phone: phone || '',
    firm_name: resolvedFirmName,
    gst_no: gst_no || '',
    avatar: avatar || (role_code === 'engineer' ? '👷‍♂️' : role_code === 'contractor' ? '🏗️' : role_code === 'director_accountant' ? '💼' : '👨‍💼'),
    status: 'ACTIVE',
    created_at: new Date().toISOString()
  };

  db.users.push(newUser);
  saveDB();

  addAuditLog({
    userId: req.body.operator_id || 'ADMIN',
    userName: req.body.operator_name || 'Administrator',
    role: 'Admin',
    action: 'Created User',
    entity: 'users',
    entityId: newUser.id,
    details: `Created user ${newUser.name} with role ${role.name} under company "${resolvedFirmName}"`
  });

  res.json({ success: true, data: newUser });
});

// Update user (Profile edit by user or Master Admin / Company Admin override)
router.put('/users/:id', (req, res) => {
  const { name, email, phone, firm_id, firm_name, gst_no, role_code, password, avatar } = req.body;
  const user = db.users.find(u => u.id === req.params.id);

  if (!user) return res.status(404).json({ success: false, message: 'User not found' });

  if (name) user.name = name;
  if (email) user.email = email;
  if (phone !== undefined) user.phone = phone;
  if (firm_id !== undefined) {
    user.firm_id = firm_id;
    const targetFirm = (db.firms || []).find(f => f.id === firm_id);
    if (targetFirm && user.role_code !== 'contractor') {
      user.firm_name = targetFirm.name;
    }
  }
  if (firm_name !== undefined) {
    user.firm_name = firm_name;
    // Sync firm name to company record if this is the company admin
    if (user.role_code === 'admin' && user.firm_id) {
      const firm = (db.firms || []).find(f => f.id === user.firm_id);
      if (firm) firm.name = firm_name;
    }
  }
  if (gst_no !== undefined) {
    user.gst_no = gst_no;
    if (user.role_code === 'admin' && user.firm_id) {
      const firm = (db.firms || []).find(f => f.id === user.firm_id);
      if (firm) firm.gst_no = gst_no;
    }
  }
  if (password) user.password = password;
  if (avatar) user.avatar = avatar;
  if (role_code) {
    const role = db.roles.find(r => r.code === role_code);
    if (role) {
      user.role_id = role.id;
      user.role_code = role.code;
      if (!avatar) {
        user.avatar = role_code === 'engineer' ? '👷‍♂️' : role_code === 'contractor' ? '🏗️' : role_code === 'director_accountant' ? '💼' : '👨‍💼';
      }
    }
  }

  saveDB();

  const isMasterOp = req.body.operator_id === 'USR-001' || req.body.role === 'Master Admin' || req.body.operator_name === 'Master Admin';

  addAuditLog({
    userId: req.body.operator_id || user.id,
    userName: req.body.operator_name || user.name,
    role: isMasterOp ? 'Master Admin' : (user.role_code === 'admin' ? 'Company Admin' : user.role_code),
    action: isMasterOp ? 'Master Admin Updated User Account' : 'Updated Profile Details',
    entity: 'users',
    entityId: user.id,
    details: `Updated details for ${user.name} (${user.email})`,
    isMaster: isMasterOp,
    firmId: user.firm_id
  });

  res.json({ success: true, message: `User "${user.name}" updated successfully!`, data: user });
});

// Delete user
router.delete('/users/:id', (req, res) => {
  const userId = req.params.id;
  const userIndex = db.users.findIndex(u => u.id === userId);

  if (userIndex === -1) {
    return res.status(404).json({ success: false, message: 'User not found' });
  }

  const user = db.users[userIndex];

  // Prevent deleting the main Master Admin account
  if (user.id === 'USR-001' || user.email === 'twishhworkspace@gmail.com' || user.role_code === 'master_admin') {
    return res.status(400).json({ success: false, message: 'Cannot delete the Platform Master Administrator account' });
  }

  db.users.splice(userIndex, 1);
  saveDB();

  addAuditLog({
    userId: req.query.operator_id || 'ADMIN',
    userName: req.query.operator_name || 'Administrator',
    role: 'Admin',
    action: 'Removed User',
    entity: 'users',
    entityId: userId,
    details: `Removed user ${user.name} (${user.role_code} - ${user.firm_name || 'Individual'}) from system directory`
  });

  res.json({ success: true, message: `User ${user.name} (${user.role_code}) removed successfully!` });
});

// Get roles
router.get('/roles', (req, res) => {
  res.json({ success: true, data: db.roles });
});

// Clean Database Reset to Master Admin ONLY
router.post('/reset-database', (req, res) => {
  try {
    const { seedDatabase } = require('../../database/seed');
    seedDatabase();
    res.json({
      success: true,
      message: 'Database reset to clean state with Master Admin ONLY (twishhworkspace@gmail.com / jigar@123).'
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Reset failed: ' + err.message });
  }
});

module.exports = router;
