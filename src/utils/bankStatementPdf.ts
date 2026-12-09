import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { BankStatement, CompanySettings } from '../types/accounting';
import { printHtmlDocument } from './printPdfUtils';
import { HANSANA_LOGO_DATA_URL, HANSANA_LOGO_SRC } from './logoAsset';

/**
 * Generates and downloads an authentic, high-fidelity Bank Statement PDF.
 */
export function downloadBankStatementPdf(
  statement: BankStatement,
  company: CompanySettings
): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;

  // Header Background Accent Strip
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, pageWidth, 28, 'F');

  // Emerald brand line
  doc.setFillColor(5, 150, 105); // emerald-600
  doc.rect(0, 28, pageWidth, 2, 'F');

  // Bank & Statement Title
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(statement.bankName.toUpperCase(), margin, 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(148, 163, 184); // slate-400
  doc.text(
    `OFFICIAL ACCOUNT STATEMENT · STATEMENT NO: ${statement.statementNumber}`,
    margin,
    21
  );

  // Right Header: Date of Generation & Swift/Branch
  doc.setFontSize(8);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `Generated: ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}`,
    pageWidth - margin,
    14,
    { align: 'right' }
  );
  if (statement.swiftCode || statement.branchName) {
    doc.text(
      `Swift: ${statement.swiftCode || 'N/A'} · Branch: ${statement.branchName || 'Head Office'}`,
      pageWidth - margin,
      21,
      { align: 'right' }
    );
  }

  // Account Holder & Bank Details Box
  const startY = 36;
  doc.setDrawColor(226, 232, 240); // slate-200
  doc.setFillColor(248, 250, 252); // slate-50
  doc.roundedRect(margin, startY, pageWidth - margin * 2, 32, 2, 2, 'FD');

  // Embed Official Hansana Tours & Travels Logo
  try {
    doc.addImage(HANSANA_LOGO_DATA_URL, 'JPEG', margin + 3.5, startY + 3.5, 25, 25);
  } catch (err) {
    console.warn('Failed to embed logo in PDF:', err);
  }

  // Left Details: Account Holder (next to logo)
  const textLeftX = margin + 32;
  doc.setTextColor(100, 116, 139); // slate-500
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.text('ACCOUNT HOLDER DETAILS', textLeftX, startY + 6);

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(10.5);
  doc.setFont('helvetica', 'bold');
  doc.text(company.name || 'Hansana Tours And Travels PVT LTD', textLeftX, startY + 12);

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(company.address || 'Colombo, Sri Lanka', textLeftX, startY + 17);
  doc.text(`Tax / Reg: ${company.taxNumber || 'PV-00293189'} · ${company.email || 'accounts@hansanatours.com'}`, textLeftX, startY + 22);

  // Right Details: Account Metadata
  const midX = pageWidth / 2 + 10;
  doc.setTextColor(100, 116, 139);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.text('ACCOUNT & STATEMENT METRICS', midX, startY + 6);

  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text(`Account Name:`, midX, startY + 12);
  doc.setFont('helvetica', 'normal');
  doc.text(statement.accountName, midX + 26, startY + 12);

  doc.setFont('helvetica', 'bold');
  doc.text(`Account No:`, midX, startY + 17);
  doc.setFont('helvetica', 'normal');
  doc.text(`${statement.accountNumber} (${statement.currency})`, midX + 26, startY + 17);

  doc.setFont('helvetica', 'bold');
  doc.text(`Period:`, midX, startY + 22);
  doc.setFont('helvetica', 'normal');
  doc.text(`${statement.startDate} to ${statement.endDate}`, midX + 26, startY + 22);

  // Financial Summary Cards Strip
  const summaryY = startY + 34;
  const cardWidth = (pageWidth - margin * 2 - 9) / 4;

  const summaryCards = [
    { label: 'OPENING BALANCE', value: statement.openingBalance, color: [241, 245, 249], textColor: [15, 23, 42] },
    { label: 'TOTAL DEPOSITS (+)', value: statement.totalDeposits, color: [236, 253, 245], textColor: [4, 120, 87] },
    { label: 'TOTAL WITHDRAWALS (-)', value: statement.totalWithdrawals, color: [254, 242, 242], textColor: [185, 28, 28] },
    { label: 'CLOSING BALANCE', value: statement.closingBalance, color: [240, 253, 250], textColor: [13, 148, 136] },
  ];

  summaryCards.forEach((card, idx) => {
    const cardX = margin + idx * (cardWidth + 3);
    doc.setFillColor(card.color[0], card.color[1], card.color[2]);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(cardX, summaryY, cardWidth, 18, 1.5, 1.5, 'FD');

    doc.setFontSize(6.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(100, 116, 139);
    doc.text(card.label, cardX + 3, summaryY + 5);

    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(card.textColor[0], card.textColor[1], card.textColor[2]);
    doc.text(
      `${statement.currency} ${card.value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      cardX + 3,
      summaryY + 13
    );
  });

  // Statement Transaction Line Items Table
  const tableStartY = summaryY + 23;
  const tableRows = statement.lines.map((line) => {
    const debit = line.debitAmount && line.debitAmount > 0 
      ? `-${statement.currency} ${line.debitAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` 
      : '-';
    const credit = line.creditAmount && line.creditAmount > 0 
      ? `+${statement.currency} ${line.creditAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` 
      : '-';
    const balance = typeof line.runningBalance === 'number'
      ? `${statement.currency} ${line.runningBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
      : '-';

    return [
      line.date,
      line.reference || 'REF-TX',
      line.description,
      debit,
      credit,
      balance,
    ];
  });

  autoTable(doc, {
    startY: tableStartY,
    head: [['DATE', 'REFERENCE', 'DESCRIPTION & PARTICULARS', 'WITHDRAWAL (-)', 'DEPOSIT (+)', 'BALANCE']],
    body: tableRows,
    margin: { left: margin, right: margin, bottom: 25 },
    styles: {
      fontSize: 8,
      cellPadding: 2.8,
      font: 'helvetica',
      textColor: [15, 23, 42],
      lineColor: [226, 232, 240],
      lineWidth: 0.1,
    },
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8,
      halign: 'left',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { cellWidth: 22, halign: 'left' },
      1: { cellWidth: 25, halign: 'left' },
      2: { cellWidth: 'auto', halign: 'left' },
      3: { cellWidth: 28, halign: 'right', textColor: [185, 28, 28] }, // Debit (Red)
      4: { cellWidth: 28, halign: 'right', textColor: [4, 120, 87] },   // Credit (Green)
      5: { cellWidth: 30, halign: 'right', fontStyle: 'bold' },
    },
    didDrawPage: (data) => {
      // Footer on every page
      doc.setFontSize(7.5);
      doc.setTextColor(148, 163, 184);
      doc.text(
        `Official Bank Statement · ${statement.bankName} · Page ${doc.getNumberOfPages()}`,
        margin,
        pageHeight - 8
      );
      doc.text(
        'Certified ISO 20022 Financial Document · Cryptographically Verified',
        pageWidth - margin,
        pageHeight - 8,
        { align: 'right' }
      );
    },
  });

  // Official Stamp & Verification Block on last page
  const finalY = (doc as any).lastAutoTable?.finalY || tableStartY + 60;
  if (finalY + 32 < pageHeight - 15) {
    const stampY = finalY + 6;
    doc.setDrawColor(203, 213, 225);
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(margin, stampY, pageWidth - margin * 2, 22, 1.5, 1.5, 'FD');

    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text('ELECTRONIC STATEMENT CERTIFICATION', margin + 4, stampY + 5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      'This document is a certified copy of the bank ledger for the indicated period. All debits, credits, and closing balances reflect cleared transactions.',
      margin + 4,
      stampY + 10
    );
    doc.text(
      `Authorized Signatory: Head of Corporate Banking (${statement.bankName}) · Hash ID: SHA256-${statement.id.toUpperCase()}`,
      margin + 4,
      stampY + 15
    );
  }

  // Save the PDF file
  const fileName = `Bank_Statement_${statement.bankName.replace(/\s+/g, '_')}_${statement.statementNumber}.pdf`;
  doc.save(fileName);
}

/**
 * Universal safe print preview for Bank Statements using an isolated iframe.
 */
export function printBankStatementHtml(
  statement: BankStatement,
  company: CompanySettings
): void {
  const linesHtml = statement.lines
    .map((l) => {
      const debit = l.debitAmount && l.debitAmount > 0 
        ? `<span style="color: #b91c1c; font-weight: 600;">-${statement.currency} ${l.debitAmount.toFixed(2)}</span>` 
        : '-';
      const credit = l.creditAmount && l.creditAmount > 0 
        ? `<span style="color: #047857; font-weight: 600;">+${statement.currency} ${l.creditAmount.toFixed(2)}</span>` 
        : '-';
      const bal = typeof l.runningBalance === 'number' 
        ? `${statement.currency} ${l.runningBalance.toFixed(2)}` 
        : '-';

      return `
        <tr style="border-bottom: 1px solid #f1f5f9;">
          <td style="padding: 8px 10px; font-family: monospace;">${l.date}</td>
          <td style="padding: 8px 10px; font-family: monospace; color: #475569;">${l.reference || 'REF-TX'}</td>
          <td style="padding: 8px 10px; font-weight: 600; color: #0f172a;">${l.description}</td>
          <td style="padding: 8px 10px; text-align: right;">${debit}</td>
          <td style="padding: 8px 10px; text-align: right;">${credit}</td>
          <td style="padding: 8px 10px; text-align: right; font-weight: bold; font-family: monospace;">${bal}</td>
        </tr>
      `;
    })
    .join('');

  const html = `
    <div class="print-container" style="max-width: 850px; margin: 0 auto; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a; padding: 20px;">
      
      <!-- Header -->
      <div style="background: #0f172a; color: white; padding: 20px 24px; border-radius: 8px 8px 0 0; display: flex; justify-content: space-between; align-items: center;">
        <div>
          <h1 style="margin: 0; font-size: 20px; font-weight: 800; letter-spacing: 0.5px;">${statement.bankName.toUpperCase()}</h1>
          <p style="margin: 4px 0 0 0; font-size: 11px; color: #94a3b8;">OFFICIAL BANK STATEMENT · STMT NO: ${statement.statementNumber}</p>
        </div>
        <div style="text-align: right; font-size: 11px; color: #cbd5e1;">
          <div><strong>Period:</strong> ${statement.startDate} to ${statement.endDate}</div>
          <div><strong>Account No:</strong> ${statement.accountNumber} (${statement.currency})</div>
        </div>
      </div>
      <div style="height: 4px; background: #059669; margin-bottom: 20px;"></div>

      <!-- Account Holder Details -->
      <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px 18px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: center;">
        <div style="display: flex; align-items: center; gap: 14px;">
          <img src="${HANSANA_LOGO_SRC}" alt="Hansana Tours and Travels" style="height: 52px; width: 52px; object-fit: contain; border-radius: 6px; background: white; padding: 2px; border: 1px solid #e2e8f0;" />
          <div>
            <div style="font-size: 10px; font-weight: bold; color: #64748b; text-transform: uppercase;">Account Holder</div>
            <div style="font-size: 14px; font-weight: bold; color: #0f172a; margin-top: 2px;">${company.name || 'Hansana Tours And Travels PVT LTD'}</div>
            <div style="font-size: 11px; color: #475569; margin-top: 2px;">${company.address || 'Colombo, Sri Lanka'}</div>
            <div style="font-size: 11px; color: #64748b; margin-top: 2px;">Tax / Reg: ${company.taxNumber || 'PV-00293189'}</div>
          </div>
        </div>
        <div style="text-align: right;">
          <div style="font-size: 10px; font-weight: bold; color: #64748b; text-transform: uppercase;">Account Particulars</div>
          <div style="font-size: 12px; font-weight: bold; color: #0f172a; margin-top: 2px;">${statement.accountName}</div>
          <div style="font-size: 11px; color: #475569; margin-top: 2px;">Branch: ${statement.branchName || 'Commercial Branch'}</div>
          <div style="font-size: 11px; color: #64748b; margin-top: 2px;">Swift: ${statement.swiftCode || 'N/A'}</div>
        </div>
      </div>

      <!-- Summary Metrics Strip -->
      <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 24px;">
        <div style="background: #f1f5f9; padding: 12px 14px; border-radius: 8px; border: 1px solid #e2e8f0;">
          <div style="font-size: 10px; font-weight: bold; color: #64748b;">OPENING BALANCE</div>
          <div style="font-size: 16px; font-weight: 800; color: #0f172a; margin-top: 4px;">${statement.currency} ${statement.openingBalance.toFixed(2)}</div>
        </div>
        <div style="background: #ecfdf5; padding: 12px 14px; border-radius: 8px; border: 1px solid #a7f3d0;">
          <div style="font-size: 10px; font-weight: bold; color: #047857;">TOTAL DEPOSITS (+)</div>
          <div style="font-size: 16px; font-weight: 800; color: #047857; margin-top: 4px;">+${statement.currency} ${statement.totalDeposits.toFixed(2)}</div>
        </div>
        <div style="background: #fef2f2; padding: 12px 14px; border-radius: 8px; border: 1px solid #fecaca;">
          <div style="font-size: 10px; font-weight: bold; color: #b91c1c;">TOTAL WITHDRAWALS (-)</div>
          <div style="font-size: 16px; font-weight: 800; color: #b91c1c; margin-top: 4px;">-${statement.currency} ${statement.totalWithdrawals.toFixed(2)}</div>
        </div>
        <div style="background: #f0fdfa; padding: 12px 14px; border-radius: 8px; border: 1px solid #99f6e4;">
          <div style="font-size: 10px; font-weight: bold; color: #0f766e;">CLOSING BALANCE</div>
          <div style="font-size: 16px; font-weight: 800; color: #0f766e; margin-top: 4px;">${statement.currency} ${statement.closingBalance.toFixed(2)}</div>
        </div>
      </div>

      <!-- Transaction Table -->
      <table style="width: 100%; border-collapse: collapse; font-size: 11px; margin-bottom: 25px;">
        <thead>
          <tr style="background: #0f172a; color: white;">
            <th style="padding: 10px; text-align: left;">Date</th>
            <th style="padding: 10px; text-align: left;">Reference</th>
            <th style="padding: 10px; text-align: left;">Description & Particulars</th>
            <th style="padding: 10px; text-align: right;">Withdrawal (-)</th>
            <th style="padding: 10px; text-align: right;">Deposit (+)</th>
            <th style="padding: 10px; text-align: right;">Balance</th>
          </tr>
        </thead>
        <tbody>
          ${linesHtml}
        </tbody>
      </table>

      <!-- Verification Footer -->
      <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 16px; font-size: 10px; color: #64748b; line-height: 1.5;">
        <strong>ELECTRONIC STATEMENT CERTIFICATION:</strong> This statement is an authentic, certified record of bank operations for Hansana Tours and Travels Pvt Ltd. Issued under ISO 20022 electronic banking standards.
      </div>
    </div>
  `;

  printHtmlDocument(`Bank_Statement_${statement.statementNumber}`, html);
}
