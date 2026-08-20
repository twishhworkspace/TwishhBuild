/**
 * Work Stages & Percentage-Wise Progress View Controller
 * Handles Stage Milestones, Contractor Claimed Completion %, Site Engineer Physical On-Site Verification %,
 * Progress Variance Reports, and Quality Observations
 */

const stagesView = {
  renderStagesScreen: async function(filterWOId = null) {
    const contentEl = document.getElementById('app-content');
    const titleEl = document.getElementById('page-title');
    const subtitleEl = document.getElementById('page-subtitle');
    const headerActions = document.getElementById('header-actions');

    const isEngineer = app.currentRole === 'engineer';
    const isContractor = app.currentRole === 'contractor';
    const isDirector = app.currentRole === 'director_accountant';

    titleEl.textContent = 'Work Stage Execution & % Verification Tracker';
    subtitleEl.textContent = isEngineer 
      ? 'Verify physical execution progress percentage on site for each construction stage'
      : isContractor 
        ? 'Update stage execution progress percentage for site engineer verification'
        : 'Monitor work stage progress percentages, contractor claims, and engineer on-site verifications';

    headerActions.innerHTML = `
      <div style="display: flex; gap: 8px;">
        ${isContractor ? `
          <button class="btn btn-primary btn-sm" onclick="stagesView.showUpdateStageModal()">
            <span>🚀</span> Update Stage Progress (%)
          </button>
        ` : ''}
        ${isEngineer ? `
          <button class="btn btn-primary btn-sm" onclick="stagesView.showQuickVerifyModal()">
            <span>🔍</span> Verify Pending Stage (%)
          </button>
        ` : ''}
      </div>
    `;

    const [stagesRes, woRes] = await Promise.all([
      app.api('/work-stages'),
      app.api('/work-orders')
    ]);

    const allStages = stagesRes.data || [];
    const workOrders = woRes.data || [];

    const displayedStages = filterWOId ? allStages.filter(s => s.work_order_id === filterWOId) : allStages;

    // Calculate Summary Stats
    const totalStages = displayedStages.length;
    const completedStages = displayedStages.filter(s => (s.engineer_verified_pct || 0) === 100).length;
    const pendingVerificationStages = displayedStages.filter(s => (s.contractor_claimed_pct || 0) > (s.engineer_verified_pct || 0)).length;
    const avgClaimedPct = totalStages > 0 ? (displayedStages.reduce((s, st) => s + (st.contractor_claimed_pct || 0), 0) / totalStages).toFixed(1) : 0;
    const avgVerifiedPct = totalStages > 0 ? (displayedStages.reduce((s, st) => s + (st.engineer_verified_pct || 0), 0) / totalStages).toFixed(1) : 0;

    contentEl.innerHTML = `
      <!-- Summary KPI Grid -->
      <div class="stats-grid">
        <div class="stat-card blue">
          <div class="stat-content">
            <div class="stat-label">Total Execution Stages</div>
            <div class="stat-value">${totalStages}</div>
            <div class="stat-subtitle">${completedStages} Stages 100% Completed</div>
          </div>
          <div class="stat-icon">🏗️</div>
        </div>

        <div class="stat-card amber">
          <div class="stat-content">
            <div class="stat-label">Pending % Verification</div>
            <div class="stat-value" style="color: var(--danger);">${pendingVerificationStages}</div>
            <div class="stat-subtitle">Contractor Claim > Engineer Verified</div>
          </div>
          <div class="stat-icon">⏳</div>
        </div>

        <div class="stat-card blue">
          <div class="stat-content">
            <div class="stat-label">Contractor Avg Progress Claim</div>
            <div class="stat-value">${avgClaimedPct}%</div>
            <div class="stat-subtitle">Overall Claimed Completion</div>
          </div>
          <div class="stat-icon">📊</div>
        </div>

        <div class="stat-card green">
          <div class="stat-content">
            <div class="stat-label">Engineer Verified Progress</div>
            <div class="stat-value" style="color: var(--success);">${avgVerifiedPct}%</div>
            <div class="stat-subtitle">Physically Inspected on Site</div>
          </div>
          <div class="stat-icon">✅</div>
        </div>
      </div>

      <!-- Filter Bar -->
      <div class="card" style="padding: 14px 20px; margin-bottom: 20px; background: #ffffff;">
        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px;">
          <div style="display: flex; align-items: center; gap: 10px;">
            <label class="form-label" style="margin-bottom: 0; font-weight: 700;">Filter by Work Order:</label>
            <select class="form-control" style="width: auto; min-width: 320px;" onchange="stagesView.renderStagesScreen(this.value || null)">
              <option value="">All Work Orders (${workOrders.length})</option>
              ${workOrders.map(w => `<option value="${w.id}" ${w.id === filterWOId ? 'selected' : ''}>${w.wo_number} - ${w.firm_name} (${w.work_type})</option>`).join('')}
            </select>
          </div>

          <div style="display: flex; gap: 8px; font-size: 12px;">
            <span style="display: flex; align-items: center; gap: 5px;">
              <span style="width: 10px; height: 10px; border-radius: 50%; background: #3b82f6; display: inline-block;"></span> Contractor Claimed %
            </span>
            <span style="display: flex; align-items: center; gap: 5px; margin-left: 10px;">
              <span style="width: 10px; height: 10px; border-radius: 50%; background: #10b981; display: inline-block;"></span> Engineer Verified %
            </span>
          </div>
        </div>
      </div>

      <!-- Work Stages Cards & Table -->
      <div class="card">
        <div class="card-header">
          <div class="card-title">
            <span>🚀</span> Work Stages Execution & Verification Breakdown (${displayedStages.length})
          </div>
        </div>
        <div class="card-body" style="padding: 0;">
          <div class="table-container" style="border: none;">
            <table class="data-table">
              <thead>
                <tr>
                  <th style="width: 40px;" class="text-center">Stage</th>
                  <th style="width: 250px;">Stage Milestone / Scope</th>
                  <th>Work Order & Firm</th>
                  <th style="width: 190px;">Contractor Claimed %</th>
                  <th style="width: 190px;">Engineer Verified %</th>
                  <th style="width: 110px;" class="text-center">Variance %</th>
                  <th>Status</th>
                  <th class="text-center" style="width: 140px;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${displayedStages.length > 0 ? displayedStages.map(stg => {
                  const claimed = stg.contractor_claimed_pct || 0;
                  const verified = stg.engineer_verified_pct || 0;
                  const variance = claimed - verified;
                  const hasVariance = Math.abs(variance) > 0.01;

                  return `
                    <tr>
                      <td class="text-center font-bold" style="font-size: 13px;">
                        <span style="width: 26px; height: 26px; border-radius: 50%; background: var(--bg-card-subtle); display: inline-flex; align-items: center; justify-content: center; border: 1px solid var(--border-color);">
                          ${stg.stage_number || '•'}
                        </span>
                      </td>
                      <td>
                        <div style="font-weight: 700; color: var(--text-primary); font-size: 13px;">${stg.stage_name}</div>
                        <div style="font-size: 11px; color: var(--text-muted); margin-top: 2px;">${stg.description || ''}</div>
                        ${stg.weightage_pct ? `<span class="badge badge-neutral" style="font-size: 10px; margin-top: 4px;">Weightage: ${stg.weightage_pct}%</span>` : ''}
                      </td>
                      <td>
                        <div style="font-weight: 600;">${stg.work_order_number}</div>
                        <div style="font-size: 11px; color: var(--text-muted);">${stg.contractor_firm || stg.contractor_name}</div>
                        <div style="font-size: 10.5px; color: var(--text-secondary);">${stg.project_name || ''}</div>
                      </td>

                      <!-- Contractor Claim Progress -->
                      <td>
                        <div style="display: flex; justify-content: space-between; font-size: 11.5px; font-weight: 700; margin-bottom: 4px;">
                          <span style="color: var(--brand-blue);">Claimed:</span>
                          <span class="mono">${claimed}%</span>
                        </div>
                        <div style="background: #e2e8f0; border-radius: 6px; height: 8px; overflow: hidden;">
                          <div style="background: #3b82f6; height: 100%; width: ${claimed}%; border-radius: 6px;"></div>
                        </div>
                        ${stg.contractor_notes ? `<div style="font-size: 10.5px; color: var(--text-muted); margin-top: 3px; font-style: italic;">"${stg.contractor_notes}"</div>` : ''}
                      </td>

                      <!-- Engineer Verified Progress -->
                      <td>
                        <div style="display: flex; justify-content: space-between; font-size: 11.5px; font-weight: 700; margin-bottom: 4px;">
                          <span style="color: var(--success);">Verified:</span>
                          <span class="mono" style="color: var(--success);">${verified}%</span>
                        </div>
                        <div style="background: #e2e8f0; border-radius: 6px; height: 8px; overflow: hidden;">
                          <div style="background: #10b981; height: 100%; width: ${verified}%; border-radius: 6px;"></div>
                        </div>
                        ${stg.engineer_notes ? `<div style="font-size: 10.5px; color: var(--text-muted); margin-top: 3px; font-style: italic;">"${stg.engineer_notes}"</div>` : ''}
                      </td>

                      <!-- Variance -->
                      <td class="text-center mono font-bold">
                        ${hasVariance ? `
                          <span class="badge ${variance > 0 ? 'badge-danger' : 'badge-info'}" style="font-size: 11px;">
                            ${variance > 0 ? '+' : ''}${variance.toFixed(1)}%
                          </span>
                        ` : `
                          <span class="badge badge-success" style="font-size: 11px;">0.0% Match</span>
                        `}
                      </td>

                      <!-- Status -->
                      <td>
                        <span class="badge ${verified === 100 ? 'badge-success' : verified > 0 ? 'badge-info' : claimed > 0 ? 'badge-warning' : 'badge-neutral'}">
                          ${stg.status || 'Not Started'}
                        </span>
                      </td>

                      <!-- Actions -->
                      <td class="text-center">
                        <div style="display: flex; gap: 5px; justify-content: center;">
                          ${isEngineer ? `
                            <button class="btn btn-primary btn-sm" onclick="stagesView.showVerifyModal('${stg.id}')" title="Verify on-site progress %">
                              <span>🔍</span> Verify %
                            </button>
                          ` : isContractor ? `
                            <button class="btn btn-primary btn-sm" onclick="stagesView.showUpdateStageModal('${stg.id}')" title="Update completion progress %">
                              <span>🚀</span> Update %
                            </button>
                          ` : `
                            <button class="btn btn-secondary btn-sm" onclick="stagesView.showStageDetailsModal('${stg.id}')">
                              Inspect
                            </button>
                          `}
                        </div>
                      </td>
                    </tr>
                  `;
                }).join('') : `
                  <tr>
                    <td colspan="8" class="text-center" style="padding: 30px; color: var(--text-muted);">
                      No execution stages found for the selected filter.
                    </td>
                  </tr>
                `}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  },

  // Modal: Contractor Updates Stage Progress (%)
  showUpdateStageModal: async function(preselectStageId = null) {
    const res = await app.api('/work-stages');
    const stages = res.data || [];

    if (stages.length === 0) {
      app.showToast('No active work stages available', 'danger');
      return;
    }

    const selectedStage = stages.find(s => s.id === preselectStageId) || stages[0];

    const bodyHtml = `
      <form id="update-stage-form">
        <div class="form-group">
          <label class="form-label">Select Work Stage / Milestone</label>
          <select class="form-control" id="stage-select" onchange="stagesView.onStageSelectionChange(this.value)">
            ${stages.map(s => `<option value="${s.id}" data-claimed="${s.contractor_claimed_pct || 0}" data-verified="${s.engineer_verified_pct || 0}" data-notes="${s.contractor_notes || ''}" ${s.id === selectedStage.id ? 'selected' : ''}>${s.work_order_number} - Stage ${s.stage_number}: ${s.stage_name}</option>`).join('')}
          </select>
        </div>

        <div style="background: #f8fafc; border: 1px solid var(--border-color); border-radius: 8px; padding: 14px; margin-bottom: 16px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
            <label class="form-label" style="margin-bottom: 0;">Claimed Stage Execution Progress (%)</label>
            <span style="font-size: 20px; font-weight: 800; font-family: var(--font-mono); color: var(--brand-blue);" id="stage-progress-val">${selectedStage.contractor_claimed_pct || 0}%</span>
          </div>

          <input type="range" min="0" max="100" step="5" value="${selectedStage.contractor_claimed_pct || 0}" class="form-control" id="stage-progress-slider" style="height: 8px; cursor: pointer;" oninput="document.getElementById('stage-progress-val').textContent = this.value + '%'; document.getElementById('stage-progress-num').value = this.value;">
          
          <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 10px;">
            <div style="font-size: 11.5px; color: var(--text-muted);">Direct Numeric Entry:</div>
            <div style="display: flex; align-items: center; gap: 6px;">
              <input type="number" min="0" max="100" step="any" id="stage-progress-num" value="${selectedStage.contractor_claimed_pct || 0}" class="form-control text-center font-bold" style="width: 80px;" oninput="document.getElementById('stage-progress-slider').value = this.value; document.getElementById('stage-progress-val').textContent = this.value + '%';">
              <span style="font-weight: 700;">%</span>
            </div>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Contractor Execution Notes & Site Readiness</label>
          <textarea class="form-control" id="stage-contractor-notes" rows="3" placeholder="Describe physical work executed on site, ready for engineer laser verification...">${selectedStage.contractor_notes || 'Work stage completed as per technical specifications. Ready for site engineer verification.'}</textarea>
        </div>
      </form>
    `;

    app.openModal('Update Work Stage Progress Percentage (%)', bodyHtml, 'Submit Progress Update', async () => {
      const stageId = document.getElementById('stage-select').value;
      const claimedPct = parseFloat(document.getElementById('stage-progress-num').value) || 0;
      const notes = document.getElementById('stage-contractor-notes').value;

      const updateRes = await app.api('/work-stages/update-claim', 'POST', {
        stage_id: stageId,
        contractor_id: app.currentUser.id,
        claimed_pct: claimedPct,
        notes
      });

      if (updateRes.success) {
        app.showToast(`Stage progress updated to ${claimedPct}%! Ready for physical on-site verification.`, 'success');
        app.closeModal();
        stagesView.renderStagesScreen();
      } else {
        app.showToast(updateRes.message || 'Error updating stage', 'danger');
      }
    }, 'modal-md');
  },

  onStageSelectionChange: function(stageId) {
    const select = document.getElementById('stage-select');
    const option = select.options[select.selectedIndex];
    const claimed = option.getAttribute('data-claimed') || 0;
    const notes = option.getAttribute('data-notes') || '';

    document.getElementById('stage-progress-slider').value = claimed;
    document.getElementById('stage-progress-num').value = claimed;
    document.getElementById('stage-progress-val').textContent = claimed + '%';
    document.getElementById('stage-contractor-notes').value = notes || 'Work stage completed as per technical specifications. Ready for site engineer verification.';
  },

  // Modal: Site Engineer Verifies Stage Percentage on Site (%)
  showVerifyModal: async function(stageId) {
    const stagesRes = await app.api('/work-stages');
    const stage = (stagesRes.data || []).find(s => s.id === stageId);
    if (!stage) return;

    const claimed = stage.contractor_claimed_pct || 0;
    const currentVerified = stage.engineer_verified_pct || claimed;

    const bodyHtml = `
      <div style="background: #fffdf5; border: 1px solid #fde68a; border-radius: 8px; padding: 14px; margin-bottom: 16px;">
        <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: #92400e;">Contractor Stage Claim</div>
        <div style="font-size: 16px; font-weight: 800; color: var(--text-primary); margin-top: 2px;">
          Stage ${stage.stage_number}: ${stage.stage_name}
        </div>
        <div style="font-size: 12px; color: var(--text-secondary); margin-top: 3px;">
          <strong>Work Order:</strong> ${stage.work_order_number} | <strong>Contractor:</strong> ${stage.contractor_firm || stage.contractor_name}
        </div>
        <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 10px; padding-top: 8px; border-top: 1px dashed #fde68a;">
          <div style="font-size: 12px;"><strong>Contractor Claimed Completion:</strong></div>
          <div style="font-size: 18px; font-weight: 800; font-family: var(--font-mono); color: var(--brand-blue);" id="contractor-claim-val" data-claimed="${claimed}">
            ${claimed}%
          </div>
        </div>
        ${stage.contractor_notes ? `<div style="font-size: 11.5px; color: var(--text-muted); margin-top: 4px; font-style: italic;">Contractor Note: "${stage.contractor_notes}"</div>` : ''}
      </div>

      <form id="verify-stage-form">
        <!-- Verified % Input Section -->
        <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 16px; margin-bottom: 16px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
            <label class="form-label" style="margin-bottom: 0; color: var(--success); font-weight: 800;">
              <span>👷‍♂️</span> Physical Verified Completion Percentage (%)
            </label>
            <span style="font-size: 22px; font-weight: 800; font-family: var(--font-mono); color: var(--success);" id="eng-verified-pct-val">${currentVerified}%</span>
          </div>

          <input type="range" min="0" max="100" step="5" value="${currentVerified}" class="form-control" id="eng-verified-pct-slider" style="height: 8px; cursor: pointer; accent-color: var(--success);" oninput="stagesView.onVerifiedSliderChange(this.value)">

          <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 12px;">
            <div style="font-size: 12px; color: var(--text-muted);">Direct Verified % Input:</div>
            <div style="display: flex; align-items: center; gap: 6px;">
              <input type="number" min="0" max="100" step="any" id="eng-verified-pct-num" value="${currentVerified}" class="form-control text-center font-bold" style="width: 85px; font-size: 14px; color: var(--success);" oninput="stagesView.onVerifiedSliderChange(this.value)">
              <span style="font-weight: 800; color: var(--success);">%</span>
            </div>
          </div>

          <!-- Live Progress Variance Bar -->
          <div style="margin-top: 12px; padding: 8px 12px; background: #ffffff; border-radius: 6px; border: 1px solid #bbf7d0; display: flex; justify-content: space-between; align-items: center;">
            <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: var(--text-muted);">Variance (Claim vs Verified):</div>
            <div style="font-size: 13.5px; font-weight: 800; font-family: var(--font-mono);" id="eng-pct-variance-val">
              0.0% (Exact Match)
            </div>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Site Engineer Physical Inspection Remarks & Quality Observations</label>
          <textarea class="form-control" id="eng-stage-remarks" rows="3" placeholder="Record physical dimensions verified, laser measurement findings, quality test results...">On-site physical inspection completed. Work executed as per structural drawings and engineering specifications.</textarea>
        </div>
      </form>
    `;

    app.openModal(`Verify Stage Progress: ${stage.stage_name}`, bodyHtml, 'Submit Physical Verification (%)', async () => {
      const verifiedPct = parseFloat(document.getElementById('eng-verified-pct-num').value) || 0;
      const remarks = document.getElementById('eng-stage-remarks').value;

      const verifyRes = await app.api('/work-stages/verify-stage', 'POST', {
        stage_id: stageId,
        verified_by: app.currentUser.id,
        verified_pct: verifiedPct,
        remarks
      });

      if (verifyRes.success) {
        app.showToast(`Work stage verified at ${verifiedPct}% on site! Recorded in immutable V2 audit trail.`, 'success');
        app.closeModal();
        stagesView.renderStagesScreen();
      } else {
        app.showToast(verifyRes.message || 'Error recording verification', 'danger');
      }
    }, 'modal-lg');

    stagesView.onVerifiedSliderChange(currentVerified);
  },

  onVerifiedSliderChange: function(val) {
    const num = Math.min(100, Math.max(0, parseFloat(val) || 0));
    const slider = document.getElementById('eng-verified-pct-slider');
    const numInput = document.getElementById('eng-verified-pct-num');
    const valDisplay = document.getElementById('eng-verified-pct-val');
    const varianceDisplay = document.getElementById('eng-pct-variance-val');
    const claimedEl = document.getElementById('contractor-claim-val');

    if (slider) slider.value = num;
    if (numInput) numInput.value = num;
    if (valDisplay) valDisplay.textContent = num + '%';

    if (claimedEl && varianceDisplay) {
      const claimed = parseFloat(claimedEl.getAttribute('data-claimed')) || 0;
      const variance = claimed - num;

      if (Math.abs(variance) < 0.01) {
        varianceDisplay.textContent = '0.0% (Exact Match)';
        varianceDisplay.style.color = '#059669';
      } else if (variance > 0) {
        varianceDisplay.textContent = `+${variance.toFixed(1)}% (Contractor Claim Exceeds Verified by ${variance.toFixed(1)}%)`;
        varianceDisplay.style.color = 'var(--danger)';
      } else {
        varianceDisplay.textContent = `${variance.toFixed(1)}% (Verified Greater by ${Math.abs(variance).toFixed(1)}%)`;
        varianceDisplay.style.color = 'var(--brand-blue)';
      }
    }
  },

  showQuickVerifyModal: async function() {
    const res = await app.api('/work-stages');
    const pending = (res.data || []).filter(s => (s.contractor_claimed_pct || 0) > (s.engineer_verified_pct || 0));

    if (pending.length > 0) {
      stagesView.showVerifyModal(pending[0].id);
    } else {
      app.showToast('All work stages are already physically verified!', 'info');
    }
  },

  showStageDetailsModal: async function(stageId) {
    const res = await app.api('/work-stages');
    const stage = (res.data || []).find(s => s.id === stageId);
    if (!stage) return;

    const claimed = stage.contractor_claimed_pct || 0;
    const verified = stage.engineer_verified_pct || 0;

    const bodyHtml = `
      <div style="margin-bottom: 16px;">
        <h3 style="font-size: 18px; font-weight: 800; color: var(--primary-dark);">${stage.stage_name}</h3>
        <div style="font-size: 12px; color: var(--text-muted);">${stage.work_order_number} • ${stage.project_name || ''}</div>
      </div>

      <div class="stats-grid" style="grid-template-columns: 1fr 1fr; margin-bottom: 16px;">
        <div class="stat-card blue" style="padding: 12px;">
          <div class="stat-label">Contractor Claimed %</div>
          <div class="stat-value" style="font-size: 20px;">${claimed}%</div>
          <div style="font-size: 11px; color: var(--text-muted); margin-top: 4px;">"${stage.contractor_notes || 'No notes'}"</div>
        </div>
        <div class="stat-card green" style="padding: 12px;">
          <div class="stat-label">Engineer Verified %</div>
          <div class="stat-value" style="font-size: 20px; color: var(--success);">${verified}%</div>
          <div style="font-size: 11px; color: var(--text-muted); margin-top: 4px;">"${stage.engineer_notes || 'Verified on site'}"</div>
        </div>
      </div>
    `;

    app.openModal(`Stage Overview: ${stage.stage_name}`, bodyHtml, null, null, 'modal-md');
  }
};
