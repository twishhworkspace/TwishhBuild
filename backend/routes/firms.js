const express = require('express');
const router = express.Router();
const { db, saveDB, nextId } = require('../../database/connection');

// GET all developer firms / companies
router.get('/', (req, res) => {
  if (!db.firms) db.firms = [];
  res.json({ success: true, data: db.firms });
});

// GET single firm
router.get('/:id', (req, res) => {
  if (!db.firms) db.firms = [];
  const firm = db.firms.find(f => f.id === req.params.id);
  if (!firm) return res.status(404).json({ success: false, message: 'Firm not found' });
  res.json({ success: true, data: firm });
});

// POST create new developer firm
router.post('/', (req, res) => {
  if (!db.firms) db.firms = [];
  const {
    name,
    legal_name,
    gst_no,
    pan_no,
    address,
    city,
    state,
    pincode,
    email,
    phone,
    bank_name,
    bank_account_no,
    bank_ifsc,
    is_default
  } = req.body;

  if (!name) {
    return res.status(400).json({ success: false, message: 'Firm / Company name is required' });
  }

  const shouldBeDefault = is_default === true || db.firms.length === 0;

  if (shouldBeDefault) {
    db.firms.forEach(f => f.is_default = false);
  }

  const newFirm = {
    id: nextId('firms', 'FIRM'),
    name,
    legal_name: legal_name || name,
    gst_no: gst_no || '',
    pan_no: pan_no || '',
    address: address || '',
    city: city || '',
    state: state || '',
    pincode: pincode || '',
    email: email || '',
    phone: phone || '',
    bank_name: bank_name || 'HDFC Bank Ltd',
    bank_account_no: bank_account_no || '502000123456',
    bank_ifsc: bank_ifsc || 'HDFC0001234',
    is_default: shouldBeDefault,
    created_at: new Date().toISOString()
  };

  db.firms.push(newFirm);

  // If default, update admin user firm_name
  if (shouldBeDefault && db.users) {
    const adminUser = db.users.find(u => u.role_code === 'admin');
    if (adminUser) {
      adminUser.firm_name = newFirm.name;
    }
  }

  saveDB();
  res.status(201).json({ success: true, data: newFirm, message: 'Firm / Company created successfully' });
});

// PUT update firm
router.put('/:id', (req, res) => {
  if (!db.firms) db.firms = [];
  const firm = db.firms.find(f => f.id === req.params.id);
  if (!firm) return res.status(404).json({ success: false, message: 'Firm not found' });

  const {
    name,
    legal_name,
    gst_no,
    pan_no,
    address,
    city,
    state,
    pincode,
    email,
    phone,
    bank_name,
    bank_account_no,
    bank_ifsc,
    is_default
  } = req.body;

  if (name) firm.name = name;
  if (legal_name !== undefined) firm.legal_name = legal_name;
  if (gst_no !== undefined) firm.gst_no = gst_no;
  if (pan_no !== undefined) firm.pan_no = pan_no;
  if (address !== undefined) firm.address = address;
  if (city !== undefined) firm.city = city;
  if (state !== undefined) firm.state = state;
  if (pincode !== undefined) firm.pincode = pincode;
  if (email !== undefined) firm.email = email;
  if (phone !== undefined) firm.phone = phone;
  if (bank_name !== undefined) firm.bank_name = bank_name;
  if (bank_account_no !== undefined) firm.bank_account_no = bank_account_no;
  if (bank_ifsc !== undefined) firm.bank_ifsc = bank_ifsc;

  if (is_default === true) {
    db.firms.forEach(f => f.is_default = false);
    firm.is_default = true;

    if (db.users) {
      const adminUser = db.users.find(u => u.role_code === 'admin');
      if (adminUser) adminUser.firm_name = firm.name;
    }
  }

  saveDB();
  res.json({ success: true, data: firm, message: 'Firm / Company updated successfully' });
});

// POST set default firm
router.post('/:id/set-default', (req, res) => {
  if (!db.firms) db.firms = [];
  const firm = db.firms.find(f => f.id === req.params.id);
  if (!firm) return res.status(404).json({ success: false, message: 'Firm not found' });

  db.firms.forEach(f => f.is_default = false);
  firm.is_default = true;

  if (db.users) {
    const adminUser = db.users.find(u => u.role_code === 'admin');
    if (adminUser) adminUser.firm_name = firm.name;
  }

  saveDB();
  res.json({ success: true, data: firm, message: `Set "${firm.name}" as default company` });
});

// DELETE firm / company workspace (Master Admin control)
router.delete('/:id', (req, res) => {
  if (!db.firms) db.firms = [];
  const index = db.firms.findIndex(f => f.id === req.params.id);
  if (index === -1) return res.status(404).json({ success: false, message: 'Company workspace not found' });

  const firm = db.firms[index];
  const firmId = firm.id;
  const firmName = firm.name;

  db.firms.splice(index, 1);

  // Clean up users belonging to this firm (except Master Admin)
  if (db.users) {
    db.users = db.users.filter(u => u.firm_id !== firmId || u.id === 'USR-001' || u.role_code === 'master_admin');
  }

  saveDB();
  res.json({ success: true, message: `Company workspace "${firmName}" deleted successfully!` });
});

module.exports = router;
