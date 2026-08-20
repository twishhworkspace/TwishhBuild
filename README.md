# 🏗️ TwishhBuild - Construction Contractor Work Management System (Production Version)

An enterprise-grade, modular web application built for construction developers, site engineers, directors/accountants, and contractors.

---

## 📂 Modular Codebase Architecture

```
Contractor Work Management System/
├── 📁 frontend/                     # Client-Side Application (HTML5, Vanilla CSS, Modular JS)
│   ├── index.html                   # Single-Page App Container
│   ├── css/
│   │   ├── style.css                # Premium Design System, CSS Variables & Layout
│   │   └── print.css                # Print Media Styles for Reports & Ledger
│   └── js/
│       ├── app.js                   # Application State, Router, Role-Switching
│       └── views/
│           ├── admin.js             # Projects, User CRUD, Quotation Edit & Baseline Amendments
│           ├── engineer.js          # Physical Verification, Quality Check (Rates Hidden)
│           ├── director.js          # Decision Matrix, Material Deductions, Advances, DLP Releases
│           ├── contractor.js        # Quotation Upload, Physical Bill Entries, MB Submissions
│           ├── stages.js            # Stage-Wise Execution & % Verification Sliders
│           └── prints.js            # Cumulative Ledger Sheets, Print Previews & CSV Exports
│
├── 📁 backend/                      # Node.js Express REST API Server
│   ├── server.js                    # Server Bootstrapper & Middleware
│   ├── config.js                    # Port, Host & Directory Paths
│   ├── routes/                      # Modular REST Controllers
│   │   ├── auth.js                  # User Authentication & CRUD (/api/users)
│   │   ├── projects.js              # Projects Management (/api/projects)
│   │   ├── workOrders.js            # Quotations, Editing, WO Conversion & Amendments (/api/work-orders)
│   │   ├── workStages.js            # Work Execution Stages & % Verification (/api/work-stages)
│   │   ├── measurements.js          # Measurement Book Entries & CSV Export (/api/measurements)
│   │   ├── approvals.js             # Quantity Decisions, Deductions & DLP Splits (/api/approvals)
│   │   ├── runningBills.js          # RA Bills, DLP Releases & Ledger CSV Export (/api/running-bills)
│   │   ├── payments.js              # Payment Disbursal & Voucher Release (/api/payments)
│   │   ├── audit.js                 # Immutable Multi-Role Audit Logs (/api/audit-logs)
│   │   └── system.js                # System Diagnostics & Baseline Reset (/api/system)
│   └── scripts/                     # Production Verification & Diagnostic Scripts
│       ├── verify_system.js         # 13-Step Comprehensive End-to-End Verification
│       ├── verify_quotation_workflow.js # Director Review, Edit & Work Order Conversion
│       ├── verify_baseline_amendment.js # Baseline Amendment & Variation Verification
│       ├── verify_advanced_features.js # Material Deductions, CSV Export & DLP Release
│       ├── verify_user_management.js # User CRUD & Admin Safety Verification
│       └── verify_retention_clearance.js # Retention Withholding & Final Bill Clearance
│
└── 📁 database/                     # Clean Atomic JSON Database Layer
    ├── connection.js                # Database Driver, Atomicity, nextId & Audit Logger
    ├── seed.js                      # Clean Baseline Initializer (1 Admin User)
    └── data/
        └── db.json                  # Persistent Database File
```

---

## 🌟 Major Workflow Features

### 1. 💼 Material Deductions, Advances & Debit Notes
- **Developer-Supplied Material Recovery**: Deduct costs for cement bags, rebar steel, or machinery diesel directly on Running Bills with custom itemized narration.
- **Mobilization Advance Recovery**: Recover advance payments progressively across interim running bills.
- **Auto-Calculated Net Payable**:
  $$\text{Net Payable} = \text{Basic Approved} - \text{TDS (1\%)} - \text{Retention} - \text{Material Ded} - \text{Advance Rec} + \text{Retention Released}$$

### 2. 📊 1-Click Excel / CSV Export (Tally / ERP Compatible)
- **Cumulative Ledger Sheet Export (`.csv`)**: 1-click download of the complete progressive ledger sheet formatted for accounting and direct ERP/Tally import.
- **Measurement Book Export (`.csv`)**: 1-click download of itemized dimensional breakdowns (`L × B × H`).

### 3. 🛡️ Defect Liability Period (DLP) & 2-Stage Retention Split
- **Flexible Retention Release Options**:
  - **Option A**: 100% Instant Release on Handover (Final Bill).
  - **Option B**: 50% on Handover (Final Bill) + 50% Post-DLP (tracked under **"🛡️ DLP Warranties & 2nd Stage"** for 6, 12, 24, or 60 months).
- **Post-DLP Retention Release**: 1-click release upon warranty completion with auto-generated payment voucher.

---

## 🚀 How to Run the Application

### 1. Start Backend Server:
```bash
node backend/server.js
```
Server runs on: **`http://127.0.0.1:5000`**

### 2. Run All Automated Verification Suites:
```bash
npm run verify           # 13-step comprehensive system verification
npm run verify:workflow  # Director quotation review, edit & WO conversion
npm run verify:amend     # Baseline amendment & contract variation
npm run verify:features  # Material deductions, CSV export & DLP release
npm run verify:retention # Retention withholding & final bill clearance
npm run verify:users     # Multi-role user CRUD & safety
```

### 3. Log In to the Web App:
- Open your browser to **`http://127.0.0.1:5000`**
- Log in with Administrator credentials:
  - **Email**: `admin@twishhbuild.com`
  - **Password**: `password123`
