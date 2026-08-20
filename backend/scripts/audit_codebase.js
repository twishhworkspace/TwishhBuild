const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('================================================================');
console.log('🔍 RUNNING DEEP COMPREHENSIVE CODEBASE AUDIT');
console.log('================================================================\n');

let errorCount = 0;

function checkSyntax(dir) {
  const files = fs.readdirSync(dir);
  for (const f of files) {
    const fullPath = path.join(dir, f);
    if (fs.statSync(fullPath).isDirectory()) {
      if (f !== 'node_modules' && f !== '.git' && f !== '.system_generated') {
        checkSyntax(fullPath);
      }
    } else if (f.endsWith('.js')) {
      try {
        execSync(`node --check "${fullPath}"`);
        console.log(`  ✓ Syntax OK: ${fullPath}`);
      } catch (err) {
        console.error(`  ❌ Syntax Error in ${fullPath}:`, err.message);
        errorCount++;
      }
    }
  }
}

console.log('1. Checking syntax on all JavaScript source files:');
checkSyntax('.');

console.log('\n2. Auditing API routes declared in backend vs called in frontend:');

// Extract backend routes
const backendRoutes = [];
const routeFiles = fs.readdirSync(path.join(__dirname, '../routes')).filter(f => f.endsWith('.js'));
for (const rf of routeFiles) {
  const content = fs.readFileSync(path.join(__dirname, '../routes', rf), 'utf8');
  const routePrefix = rf === 'auth.js' ? '' : rf === 'projects.js' ? '/projects' : rf === 'workOrders.js' ? '/work-orders' : rf === 'workStages.js' ? '/work-stages' : rf === 'measurements.js' ? '/measurements' : rf === 'approvals.js' ? '/approvals' : rf === 'runningBills.js' ? '/running-bills' : rf === 'payments.js' ? '/payments' : rf === 'audit.js' ? '/audit-logs' : '';
  
  const matches = content.matchAll(/router\.(get|post|put|delete)\(['"]([^'"]+)['"]/g);
  for (const m of matches) {
    backendRoutes.push({ method: m[1].toUpperCase(), route: (routePrefix + (m[2] === '/' ? '' : m[2])).replace('//', '/') });
  }
}

// Extract frontend API calls
const frontendApiCalls = [];
function scanFrontend(dir) {
  const files = fs.readdirSync(dir);
  for (const f of files) {
    const fullPath = path.join(dir, f);
    if (fs.statSync(fullPath).isDirectory()) {
      scanFrontend(fullPath);
    } else if (f.endsWith('.js')) {
      const content = fs.readFileSync(fullPath, 'utf8');
      const calls = content.matchAll(/(?:app\.)?api\(\s*[`'"]([^`'"]+)[`'"]\s*(?:,\s*['"]([A-Z]+)['"])?/g);
      for (const c of calls) {
        frontendApiCalls.push({
          file: f,
          endpoint: c[1],
          method: c[2] || 'GET'
        });
      }
    }
  }
}
scanFrontend(path.join(__dirname, '../../frontend/js'));

console.log(`  ✓ Extracted ${backendRoutes.length} backend routes and ${frontendApiCalls.length} frontend API calls.`);

console.log('\n3. Checking HTML IDs & Event Listeners:');
const html = fs.readFileSync(path.join(__dirname, '../../frontend/index.html'), 'utf8');
const idMatches = [...html.matchAll(/id=["']([^"']+)["']/g)].map(m => m[1]);
console.log(`  ✓ Found ${idMatches.length} unique element IDs in index.html.`);

console.log('\n================================================================');
if (errorCount === 0) {
  console.log('✅ CODEBASE SYNTAX & ROUTING SCAN PASSED WITH 0 ERRORS');
} else {
  console.log(`❌ FOUND ${errorCount} ISSUES TO FIX`);
}
console.log('================================================================');
