/**
 * Prints View Controller
 * Formats and renders print-ready authentic construction sheets:
 * 1. Work Order Sheet (Itemized format)
 * 2. Cumulative Running Bill & Payment Ledger (Progressive Ledger Sheet)
 * 3. Payment Voucher Receipt
 */

const printsView = {
  // 1. Print Work Order (Itemized Work Order Sheet)
  printWorkOrder: async function(workOrderId) {
    const res = await app.api(`/work-orders/${workOrderId}`);
    if (!res.success) return;
    const wo = res.data;
    const items = wo.items || [];
    const project = wo.project || {};

    const printHtml = `
      <div class="printable-sheet">
        <!-- Developer Header -->
        <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #b45309; padding-bottom: 8px; margin-bottom: 12px;">
          <div style="display: flex; align-items: center; gap: 12px;">
            <img src="/assets/logo.png" alt="Logo" style="height: 46px; width: auto; object-fit: contain;">
            <div>
              <div style="font-size: 24px; font-weight: 900; color: #d97706; letter-spacing: 0.5px;">
                ${project.developer_name || 'TWISHHBUILD DEVELOPERS - HORIZON TOWERS'}
              </div>
              <div style="font-size: 11px; color: #475569; margin-top: 2px;">
                Address: ${project.address || 'Horizon Towers, Expressway Enclave, Pune/Mumbai'}
              </div>
            </div>
          </div>
          <div style="text-align: right; font-size: 11px; color: #475569;">
            <div><strong>Mobile No:</strong> ${project.mobile || '+91 98220 12345'}</div>
            <div><strong>Email ID:</strong> ${project.email || 'info@twishhbuild.com'}</div>
          </div>
        </div>

        <!-- Work Order Title Bar -->
        <div style="text-align: center; font-size: 18px; font-weight: 800; color: #065f46; text-decoration: underline; margin-bottom: 14px;">
          Work Order
        </div>

        <!-- Contractor & Site Info Box -->
        <div style="border: 1px solid #000; padding: 10px; margin-bottom: 14px; font-size: 12px; line-height: 1.6;">
          <div style="display: flex; justify-content: space-between;">
            <div>
              <div><strong>To Firm:</strong> ${wo.firm_name}</div>
              <div><strong>Site Name:</strong> ${wo.site_name}</div>
              <div><strong>Gst No:</strong> ${wo.gst_no || '-'}</div>
            </div>
            <div style="text-align: right;">
              <div><strong>WO No:</strong> ${wo.wo_number}</div>
              <div><strong>Date:</strong> ${app.formatDate(wo.start_date)}</div>
              <div><strong>Scope:</strong> ${wo.work_type}</div>
            </div>
          </div>
        </div>

        <!-- Scope & Flat/Point Item Breakdown Table (Matching User Reference Image) -->
        <table class="print-table">
          <thead>
            <tr>
              <th style="width: 40px; text-align: center;">Sr No</th>
              <th>Particular</th>
              <th style="width: 100px; text-align: center;">Point/flat</th>
              <th style="width: 110px; text-align: right;">Rate (₹)</th>
              <th style="width: 130px; text-align: right;">Total (₹)</th>
            </tr>
          </thead>
          <tbody>
            ${items.map(it => `
              <tr style="${it.is_header ? 'background-color: #ffedd5; font-weight: 700;' : ''}">
                <td style="text-align: center; font-weight: 700;">${it.sr_no}</td>
                <td style="${it.is_header ? 'font-weight: 800; color: #000;' : ''}">${it.particular}</td>
                <td style="text-align: center; font-weight: ${it.is_header ? '800' : '500'};">${it.quantity || '-'}</td>
                <td style="text-align: right; font-family: var(--font-mono);">${it.rate > 0 ? it.rate.toLocaleString('en-IN') : ''}</td>
                <td style="text-align: right; font-family: var(--font-mono); font-weight: 700;">
                  ${it.total_amount > 0 ? it.total_amount.toLocaleString('en-IN') : '-'}
                </td>
              </tr>
            `).join('')}
            <!-- Empty rows to match physical paper ledger style -->
            <tr><td style="text-align:center;">8</td><td></td><td></td><td></td><td style="text-align:right;">-</td></tr>
            <tr><td style="text-align:center;">9</td><td></td><td></td><td></td><td style="text-align:right;">-</td></tr>
            <tr><td style="text-align:center;">10</td><td></td><td></td><td></td><td style="text-align:right;">-</td></tr>
          </tbody>
          <tfoot>
            <tr style="background-color: #fce7cb; font-weight: 800; font-size: 13px;">
              <td colspan="4" style="text-align: right;">Quotation Total :</td>
              <td style="text-align: right; font-family: var(--font-mono); font-size: 14px;">
                ${wo.quotation_total.toLocaleString('en-IN')}
              </td>
            </tr>
            <tr style="background-color: #ffedd5; font-weight: 800; font-size: 13px;">
              <td colspan="4" style="text-align: right;">GST Amount :</td>
              <td style="text-align: right; font-family: var(--font-mono);">
                ${(wo.grand_total - wo.quotation_total).toLocaleString('en-IN')}
              </td>
            </tr>
            <tr style="background-color: #fbd38d; font-weight: 900; font-size: 14px;">
              <td colspan="4" style="text-align: right;">GRAND TOTAL :</td>
              <td style="text-align: right; font-family: var(--font-mono); color: #000;">
                ₹${wo.grand_total.toLocaleString('en-IN')}
              </td>
            </tr>
          </tfoot>
        </table>

        <!-- Terms & Signatures -->
        <div style="display: flex; justify-content: space-between; margin-top: 50px; font-size: 12px; padding: 0 20px;">
          <div style="text-align: center; border-top: 1px solid #000; width: 200px; padding-top: 6px;">
            <strong>Contractor Acceptance</strong><br>
            <span style="font-size: 10px; color: #64748b;">(Sign & Firm Seal)</span>
          </div>
          <div style="text-align: center; border-top: 1px solid #000; width: 200px; padding-top: 6px;">
            <strong>For TWISHHBUILD DEVELOPERS</strong><br>
            <span style="font-size: 10px; color: #64748b;">(Authorized Signatory)</span>
          </div>
        </div>
      </div>
    `;

    app.openPrintModal(`Work Order Print Preview - ${wo.wo_number}`, printHtml);
  },

  // 2. Print Cumulative Running Bill & Payment Ledger (Exact Match to User Reference Sheet - Right Page)
  printCumulativeLedger: async function(workOrderId) {
    const res = await app.api(`/running-bills/ledger/${workOrderId}`);
    if (!res.success) return;
    const { header, rows, summary } = res.data;

    const printHtml = `
      <div class="printable-sheet" style="font-size: 11px;">
        <!-- Header -->
        <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #b45309; padding-bottom: 6px; margin-bottom: 10px;">
          <div style="display: flex; align-items: center; gap: 10px;">
            <img src="/assets/logo.png" alt="Logo" style="height: 40px; width: auto; object-fit: contain;">
            <div>
              <div style="font-size: 20px; font-weight: 900; color: #d97706; letter-spacing: 0.5px;">
                ${header.developer_name}
              </div>
              <div style="font-size: 11px; font-weight: 700; color: #1e293b; margin-top: 2px;">
                Firm: ${header.firm_name}
              </div>
            </div>
          </div>
          <div style="text-align: right; background: #fffbeb; border: 1px solid #fde68a; padding: 6px 10px; border-radius: 4px;">
            <div style="font-weight: 800; color: #b45309;">Quotation :- ${header.quotation_total.toLocaleString('en-IN')} + GST</div>
            <div style="font-size: 10px; font-weight: 700; color: #000;">TOTAL = ${header.quotation_total.toLocaleString('en-IN')}</div>
          </div>
        </div>

        <!-- Running Bill Ledger Table -->
        <table class="print-table" style="font-size: 10.5px;">
          <thead>
            <tr>
              <th style="width: 25px; text-align: center;">No</th>
              <th style="width: 75px; text-align: center;">Date</th>
              <th>Particular</th>
              <th style="width: 75px; text-align: right;">Basic (₹)</th>
              <th style="width: 50px; text-align: right;">Gst</th>
              <th style="width: 75px; text-align: right;">Total (₹)</th>
              <th style="width: 85px; text-align: right; background: #fef08a;">Total Bill (₹)</th>
              <th style="width: 85px; text-align: right; background: #ffedd5;">Cheque Amount</th>
              <th style="width: 60px; text-align: right; background: #fee2e2;">TDS (1%)</th>
              <th style="width: 65px; text-align: right; background: #fef3c7;">Retention</th>
              <th style="width: 70px; text-align: right; background: #f1f5f9;">Mat. Ded</th>
              <th style="width: 65px; text-align: right; background: #f1f5f9;">Adv. Rec</th>
              <th style="width: 85px; text-align: right; background: #fef08a; font-weight: 800;">Balance Outstanding</th>
              <th>Remarks</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map(r => `
              <tr>
                <td style="text-align: center; font-weight: 700;">${r.sr_no}</td>
                <td style="text-align: center; font-family: var(--font-mono);">${r.date}</td>
                <td style="font-weight: 600;">${r.particular}</td>
                <td style="text-align: right; font-family: var(--font-mono);">${r.basic > 0 ? r.basic.toLocaleString('en-IN') : '-'}</td>
                <td style="text-align: right; font-family: var(--font-mono);">${r.gst > 0 ? r.gst.toLocaleString('en-IN') : '-'}</td>
                <td style="text-align: right; font-family: var(--font-mono); font-weight: 600;">${r.total > 0 ? r.total.toLocaleString('en-IN') : '-'}</td>
                <td style="text-align: right; font-family: var(--font-mono); font-weight: 800; background: #fef9c3;">
                  ${r.total_bill.toLocaleString('en-IN')}
                </td>
                <td style="text-align: right; font-family: var(--font-mono); font-weight: 700; background: #ffedd5; color: #065f46;">
                  ${r.cheque_amount > 0 ? r.cheque_amount.toLocaleString('en-IN') : '-'}
                </td>
                <td style="text-align: right; font-family: var(--font-mono); background: #fee2e2; color: #991b1b;">
                  ${r.tds > 0 ? r.tds.toLocaleString('en-IN') : '-'}
                </td>
                <td style="text-align: right; font-family: var(--font-mono); background: #fef3c7; color: #92400e;">
                  ${r.retention > 0 ? `${r.retention.toLocaleString('en-IN')}${r.retention_pct ? ` (${r.retention_pct}%)` : ''}` : (r.retention_released > 0 ? `<span style="color:#065f46;">+₹${r.retention_released.toLocaleString('en-IN')} Rel</span>` : '-')}
                </td>
                <td style="text-align: right; font-family: var(--font-mono); color: #dc2626;">
                  ${r.material_deduction > 0 ? `-₹${r.material_deduction.toLocaleString('en-IN')}` : '-'}
                </td>
                <td style="text-align: right; font-family: var(--font-mono); color: #b45309;">
                  ${r.advance_recovery > 0 ? `-₹${r.advance_recovery.toLocaleString('en-IN')}` : '-'}
                </td>
                <td style="text-align: right; font-family: var(--font-mono); font-weight: 900; background: #fef9c3; color: #b45309;">
                  ${r.balance.toLocaleString('en-IN')}
                </td>
                <td style="font-size: 10px; color: #475569;">${r.remarks}</td>
              </tr>
            `).join('')}
            <!-- Empty rows to mimic authentic physical continuous ledger book -->
            <tr><td style="text-align:center;">${rows.length + 1}</td><td style="text-align:center;">-</td><td></td><td style="text-align:right;">-</td><td style="text-align:right;">-</td><td style="text-align:right;">-</td><td style="text-align:right; font-weight:700;">${summary.total_billed.toLocaleString('en-IN')}</td><td style="text-align:right;">-</td><td style="text-align:right;">-</td><td style="text-align:right;">-</td><td style="text-align:right;">-</td><td style="text-align:right;">-</td><td style="text-align:right; font-weight:700;">${summary.current_balance.toLocaleString('en-IN')}</td><td></td></tr>
          </tbody>
        </table>

        <!-- Summary Footer Card -->
        <div style="display: grid; grid-template-columns: repeat(6, 1fr); gap: 8px; margin-top: 14px; background: #f8fafc; border: 1px solid #cbd5e1; padding: 10px; border-radius: 4px;">
          <div>
            <div style="font-size: 9.5px; text-transform: uppercase; color: #64748b; font-weight: 700;">Total Quotation</div>
            <div style="font-size: 12.5px; font-weight: 800; font-family: var(--font-mono); color: #0f172a;">${app.formatCurrency(summary.total_quotation)}</div>
          </div>
          <div>
            <div style="font-size: 9.5px; text-transform: uppercase; color: #64748b; font-weight: 700;">Cumulative Billed</div>
            <div style="font-size: 12.5px; font-weight: 800; font-family: var(--font-mono); color: #1e40af;">${app.formatCurrency(summary.total_billed)}</div>
          </div>
          <div>
            <div style="font-size: 9.5px; text-transform: uppercase; color: #64748b; font-weight: 700;">Total TDS (1%)</div>
            <div style="font-size: 12.5px; font-weight: 800; font-family: var(--font-mono); color: #b45309;">${app.formatCurrency(summary.total_tds_deducted)}</div>
          </div>
          <div>
            <div style="font-size: 9.5px; text-transform: uppercase; color: #64748b; font-weight: 700;">Retention Held</div>
            <div style="font-size: 12.5px; font-weight: 800; font-family: var(--font-mono); color: #92400e;">${app.formatCurrency(summary.total_retention_withheld || 0)}</div>
          </div>
          <div>
            <div style="font-size: 9.5px; text-transform: uppercase; color: #64748b; font-weight: 700;">Material / Adv Ded</div>
            <div style="font-size: 12.5px; font-weight: 800; font-family: var(--font-mono); color: #dc2626;">${app.formatCurrency((summary.total_material_deductions || 0) + (summary.total_advance_recovered || 0))}</div>
          </div>
          <div>
            <div style="font-size: 9.5px; text-transform: uppercase; color: #64748b; font-weight: 700;">Balance Outstanding</div>
            <div style="font-size: 12.5px; font-weight: 900; font-family: var(--font-mono); color: #dc2626;">${app.formatCurrency(summary.current_balance)}</div>
          </div>
        </div>

        <div style="margin-top: 14px; text-align: right;">
          <a href="/api/running-bills/ledger/${workOrderId}/export-csv" class="btn btn-secondary btn-sm" download style="text-decoration: none; display: inline-flex; align-items: center; gap: 6px;">
            <span>📊</span> Export to Excel / CSV (Tally/ERP)
          </a>
        </div>
      </div>
    `;

    app.openPrintModal(`Cumulative Running Bill Ledger - ${header.firm_name}`, printHtml);
  },

  exportLedgerCSV: function(workOrderId) {
    window.location.href = `/api/running-bills/ledger/${workOrderId}/export-csv`;
  },

  exportMeasurementCSV: function(measurementId) {
    window.location.href = `/api/measurements/${measurementId}/export-csv`;
  },

  // 3. Print Payment Voucher Receipt
  printPaymentVoucher: async function(runningBillId) {
    const [billsRes, payRes] = await Promise.all([
      app.api('/running-bills'),
      app.api('/payments')
    ]);

    const bill = (billsRes.data || []).find(b => b.id === runningBillId);
    if (!bill) return;

    const payment = (payRes.data || []).find(p => p.running_bill_id === bill.id) || {
      voucher_no: 'VCH-PENDING',
      payment_date: new Date().toISOString(),
      amount: bill.paid_amount || bill.net_payable,
      payment_mode: 'Cheque / NEFT',
      cheque_utr_no: 'CHQ-CLEARED',
      bank_name: 'HDFC Bank Ltd'
    };

    const printHtml = `
      <div class="printable-sheet" style="max-width: 700px; margin: 0 auto;">
        <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #000; padding-bottom: 10px; margin-bottom: 14px;">
          <div style="display: flex; align-items: center; gap: 12px;">
            <img src="/assets/logo.png" alt="Logo" style="height: 44px; width: auto; object-fit: contain;">
            <div>
              <div style="font-size: 20px; font-weight: 900; color: #0f172a;">TWISHH<span style="color: #f59e0b;">BUILD</span> DEVELOPERS</div>
              <div style="font-size: 11.5px; color: #475569;">Corporate Finance & Accounts Division • Twishh<span style="color: #f59e0b;">Build</span></div>
            </div>
          </div>
          <div style="text-align: right;">
            <div style="font-size: 15px; font-weight: 800; text-decoration: underline; color: #1e293b;">OFFICIAL PAYMENT VOUCHER</div>
          </div>
        </div>

        <div style="display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 16px;">
          <div>
            <div><strong>Voucher No:</strong> <span class="mono">${payment.voucher_no}</span></div>
            <div><strong>Paid To:</strong> ${bill.contractor_firm || bill.particular}</div>
            <div><strong>Work Order Ref:</strong> ${bill.work_order_number}</div>
          </div>
          <div style="text-align: right;">
            <div><strong>Voucher Date:</strong> ${app.formatDate(payment.payment_date)}</div>
            <div><strong>Running Bill No:</strong> ${bill.bill_code}</div>
            <div><strong>Payment Mode:</strong> ${payment.payment_mode}</div>
          </div>
        </div>

        <table class="print-table">
          <thead>
            <tr>
              <th>Description / Account Head</th>
              <th style="width: 140px; text-align: right;">Amount (₹)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <strong>Gross Work Value (Running Bill ${bill.bill_code})</strong><br>
                <span style="font-size: 11px; color: #475569;">${bill.work_type}</span>
              </td>
              <td style="text-align: right; font-family: var(--font-mono); font-weight: 700;">
                ${bill.basic_amount.toLocaleString('en-IN')}
              </td>
            </tr>
            <tr>
              <td style="color: #991b1b;">
                Less: TDS Deducted @ ${bill.tds_pct}% under Section 194C
              </td>
              <td style="text-align: right; font-family: var(--font-mono); color: #991b1b;">
                -${bill.tds_amount.toLocaleString('en-IN')}
              </td>
            </tr>
            ${bill.retention_amount > 0 ? `
              <tr>
                <td style="color: #991b1b;">Less: Security Deposit Retention @ ${bill.retention_pct}%</td>
                <td style="text-align: right; font-family: var(--font-mono); color: #991b1b;">-${bill.retention_amount.toLocaleString('en-IN')}</td>
              </tr>
            ` : ''}
            ${bill.material_deduction > 0 ? `
              <tr>
                <td style="color: #dc2626;">Less: Material Deduction (${bill.material_deduction_particular || 'Developer Supplied Materials'})</td>
                <td style="text-align: right; font-family: var(--font-mono); color: #dc2626;">-${bill.material_deduction.toLocaleString('en-IN')}</td>
              </tr>
            ` : ''}
            ${bill.advance_recovery > 0 ? `
              <tr>
                <td style="color: #b45309;">Less: Mobilization Advance Recovery Deduction</td>
                <td style="text-align: right; font-family: var(--font-mono); color: #b45309;">-${bill.advance_recovery.toLocaleString('en-IN')}</td>
              </tr>
            ` : ''}
            ${bill.retention_released > 0 ? `
              <tr>
                <td style="color: #065f46; font-weight: 700;">Add: Retention Money Released on Handover</td>
                <td style="text-align: right; font-family: var(--font-mono); color: #065f46; font-weight: 700;">+${bill.retention_released.toLocaleString('en-IN')}</td>
              </tr>
            ` : ''}
          </tbody>
          <tfoot>
            <tr style="background: #fef08a; font-weight: 900; font-size: 14px;">
              <td style="text-align: right;">NET DISBURSED AMOUNT :</td>
              <td style="text-align: right; font-family: var(--font-mono); color: #065f46;">
                ₹${payment.amount.toLocaleString('en-IN')}
              </td>
            </tr>
          </tfoot>
        </table>

        <div style="margin-top: 16px; font-size: 12px; line-height: 1.6; background: #f8fafc; border: 1px solid #cbd5e1; padding: 10px;">
          <div><strong>Drawn On Bank:</strong> ${payment.bank_name || 'HDFC Bank Ltd'}</div>
          <div><strong>Cheque / UTR Transaction Reference:</strong> <span class="mono font-bold">${payment.cheque_utr_no}</span></div>
          <div><strong>Narration:</strong> ${payment.remarks || 'Cleared payment'}</div>
        </div>

        <div style="display: flex; justify-content: space-between; margin-top: 50px; font-size: 12px; padding: 0 20px;">
          <div style="text-align: center; border-top: 1px solid #000; width: 180px; padding-top: 4px;">
            <strong>Prepared by (Accountant)</strong>
          </div>
          <div style="text-align: center; border-top: 1px solid #000; width: 180px; padding-top: 4px;">
            <strong>Approved by (Director)</strong>
          </div>
          <div style="text-align: center; border-top: 1px solid #000; width: 180px; padding-top: 4px;">
            <strong>Receiver's Signature</strong>
          </div>
        </div>
      </div>
    `;

    app.openPrintModal(`Payment Voucher - ${payment.voucher_no}`, printHtml);
  }
};
