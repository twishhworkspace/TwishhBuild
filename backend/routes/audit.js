const express = require('express');
const router = express.Router();
const { db } = require('../../database/connection');

// Get audit logs - Strictly isolate Master Admin platform trails to Master Admin only
router.get('/', (req, res) => {
  const { entity, entityId, userId, role, viewerRole, firmId } = req.query;
  let logs = [...db.audit_logs];

  // Determine if requester is Master Admin
  const isMasterViewer = viewerRole === 'master_admin';

  if (!isMasterViewer) {
    // Non-master viewers (Company Admin, Engineer, Director, Contractor) CANNOT see Master Admin audit trials
    logs = logs.filter(l => {
      const isMasterLog = l.is_master === true ||
                          (l.role && l.role.toLowerCase().includes('master')) ||
                          l.user_id === 'USR-001' ||
                          l.entity === 'platform' ||
                          l.entity === 'master_admin';
      if (isMasterLog) return false;
      if (firmId && l.firm_id && l.firm_id !== firmId) return false;
      return true;
    });
  }

  if (entity) logs = logs.filter(l => l.entity === entity);
  if (entityId) logs = logs.filter(l => l.entity_id === entityId);
  if (userId) logs = logs.filter(l => l.user_id === userId);
  if (role) logs = logs.filter(l => l.role && l.role.toLowerCase() === role.toLowerCase());

  // Sort descending by timestamp
  logs.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  res.json({ success: true, data: logs });
});

module.exports = router;
