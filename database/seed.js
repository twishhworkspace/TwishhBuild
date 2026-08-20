const path = require('path');
const { db, saveDB } = require('./connection');

function seedDatabase() {
  console.log('Resetting database with Master Admin ONLY (twishhworkspace@gmail.com / jigar@123)...');

  // 1. ROLES
  db.roles = [
    {
      id: 'ROLE-MASTER',
      name: 'Master Admin',
      code: 'master_admin',
      description: 'Platform Superadmin: View global cross-company analytics, manage tenant workspaces, reset company admin credentials'
    },
    {
      id: 'ROLE-ADMIN',
      name: 'Company Admin',
      code: 'admin',
      description: 'Company Administrator: Manage company projects, work orders, assign engineers & contractors, generate bills'
    },
    {
      id: 'ROLE-ENGINEER',
      name: 'Engineer',
      code: 'engineer',
      description: 'Site operations: View assigned projects, review contractor measurements, submit verified measurements'
    },
    {
      id: 'ROLE-DIRECTOR',
      name: 'Director / Accountant',
      code: 'director_accountant',
      description: 'Financial authority: Review comparison sheets, approve quantities, request re-measurement, generate running bills, release payments'
    },
    {
      id: 'ROLE-CONTRACTOR',
      name: 'Contractor',
      code: 'contractor',
      description: 'Field execution: View assigned work orders, submit physical bill entries and itemized measurements, view status and running bills'
    }
  ];

  // 2. USERS (Only Master Admin retained)
  db.users = [
    {
      id: 'USR-001',
      role_id: 'ROLE-MASTER',
      role_code: 'master_admin',
      name: 'Master Admin',
      email: 'twishhworkspace@gmail.com',
      password: 'jigar@123',
      phone: '8805132884',
      firm_id: null,
      firm_name: 'Twishh Global Platform',
      avatar: '⚡',
      created_at: new Date().toISOString()
    }
  ];

  // 3. DEVELOPER FIRMS / COMPANIES
  db.firms = [];

  // 4. EMPTY TRANSACTIONAL COLLECTIONS
  db.projects = [];
  db.work_orders = [];
  db.work_order_items = [];
  db.work_stages = [];
  db.measurements = [];
  db.measurement_items = [];
  db.measurement_attachments = [];
  db.approvals = [];
  db.running_bills = [];
  db.payments = [];
  db.audit_logs = [];
  db.material_deductions = [];
  db.mobilization_advances = [];
  db.dlp_records = [];

  saveDB();
  console.log('Database successfully reset to clean state with ONLY Master Admin (twishhworkspace@gmail.com / jigar@123)!');
}

if (require.main === module) {
  seedDatabase();
}

module.exports = { seedDatabase };
