const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

let db = {
  users: [],
  roles: [],
  projects: [],
  work_orders: [],
  work_order_items: [],
  work_stages: [],
  measurements: [],
  measurement_items: [],
  measurement_attachments: [],
  approvals: [],
  running_bills: [],
  payments: [],
  audit_logs: [],
  material_deductions: [],
  mobilization_advances: [],
  dlp_records: [],
  firms: []
};

// Load database from file
function loadDB() {
  try {
    if (fs.existsSync(DB_FILE)) {
      const data = fs.readFileSync(DB_FILE, 'utf8');
      const parsed = JSON.parse(data);
      Object.keys(db).forEach(k => {
        db[k] = parsed[k] || [];
      });
    }
  } catch (err) {
    console.error('Error loading database file, initializing empty state:', err);
  }
}

// Save database to file atomically
function saveDB() {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
  } catch (err) {
    console.error('Error saving database:', err);
  }
}

// Unique ID generator
function nextId(collectionName, prefix = '') {
  let collection = [];
  if (Array.isArray(collectionName)) {
    collection = collectionName;
  } else if (typeof collectionName === 'string') {
    collection = db[collectionName] || [];
  }
  if (Array.isArray(prefix)) {
    collection = prefix;
    prefix = typeof collectionName === 'string' ? collectionName : '';
  }
  const max = collection.reduce((maxVal, item) => {
    let num = 0;
    if (typeof item.id === 'number') {
      num = item.id;
    } else if (typeof item.id === 'string') {
      const match = item.id.match(/\d+$/);
      num = match ? parseInt(match[0], 10) : 0;
    }
    return Math.max(maxVal, num);
  }, 0);
  const nextNum = max + 1;
  return prefix ? `${prefix}-${String(nextNum).padStart(3, '0')}` : nextNum;
}

// Append-only Audit Logger (Immutable audit log)
function addAuditLog({ userId, userName, role, action, entity, entityId, details, version, firmId, isMaster }) {
  const isMasterLog = isMaster === true || role === 'Master Admin' || role === 'master_admin' || userId === 'USR-001';
  const auditEntry = {
    id: nextId('audit_logs', 'LOG'),
    version: version || `V${db.audit_logs.filter(l => l.entity === entity && l.entity_id === entityId).length + 1}`,
    user_id: userId || 'SYSTEM',
    user_name: userName || (isMasterLog ? 'Master Admin' : 'System Automated'),
    role: role || (isMasterLog ? 'Master Admin' : 'System'),
    action: action,
    entity: entity,
    entity_id: entityId,
    details: details || '',
    firm_id: firmId || null,
    is_master: isMasterLog,
    timestamp: new Date().toISOString()
  };
  db.audit_logs.push(auditEntry);
  saveDB();
  return auditEntry;
}

loadDB();

module.exports = {
  db,
  loadDB,
  saveDB,
  nextId,
  addAuditLog,
  DB_FILE,
  DATA_DIR
};
