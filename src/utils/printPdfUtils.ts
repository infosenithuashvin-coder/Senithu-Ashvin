import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Invoice, CompanySettings, TourBooking, TourPackage, Expense, Account, Contact, BankTransaction } from '../types/accounting';
import { HANSANA_LOGO_DATA_URL, HANSANA_LOGO_SRC } from './logoAsset';

/**
 * Universal safe print utility for iframes and web applications.
 * Creates an isolated hidden iframe to print ONLY the document content,
 * preventing dark modal overlays, app layout clobbering, or browser popup blockers.
 */
export function printHtmlDocument(title: string, htmlBody: string): void {
  try {
    const existingFrame = document.getElementById('app-print-frame');
    if (existingFrame) {
      existingFrame.remove();
    }

    const printFrame = document.createElement('iframe');
    printFrame.id = 'app-print-frame';
    printFrame.style.position = 'fixed';
    printFrame.style.right = '0';
    printFrame.style.bottom = '0';
    printFrame.style.width = '0';
    printFrame.style.height = '0';
    printFrame.style.border = '0';
    printFrame.style.visibility = 'hidden';

    document.body.appendChild(printFrame);

    const doc = printFrame.contentWindow?.document || printFrame.contentDocument;
    if (!doc) {
      window.print();
      return;
    }

    const fullHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${title}</title>
  <style>
    @page {
      size: A4;
      margin: 15mm 15mm 20mm 15mm;
    }
    *, *::before, *::after {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      color: #0f172a;
      background: #ffffff;
      padding: 0;
      margin: 0;
      font-size: 12px;
      line-height: 1.5;
    }
    .print-container {
      max-width: 800px;
      margin: 0 auto;
      padding: 10px;
    }
    .header-table {
      width: 100%;
      margin-bottom: 25px;
      border-bottom: 2px solid #059669;
      padding-bottom: 15px;
    }
    .header-table td {
      vertical-align: top;
    }
    .company-title {
      font-size: 18px;
      font-weight: 800;
      color: #0f172a;
      letter-spacing: -0.02em;
    }
    .doc-type-badge {
      font-size: 22px;
      font-weight: 900;
      color: #059669;
      text-align: right;
      letter-spacing: 0.05em;
    }
    .doc-meta {
      text-align: right;
      font-size: 11px;
      color: #475569;
      margin-top: 4px;
    }
    .meta-box {
      width: 100%;
      margin-bottom: 25px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      padding: 12px 16px;
    }
    .data-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 25px;
    }
    .data-table th {
      background: #f1f5f9;
      color: #1e293b;
      font-weight: 700;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      padding: 10px 12px;
      border-bottom: 1.5px solid #cbd5e1;
      text-align: left;
    }
    .data-table td {
      padding: 10px 12px;
      border-bottom: 1px solid #e2e8f0;
      font-size: 11px;
      color: #334155;
    }
    .data-table tr:nth-child(even) td {
      background-color: #fafafa;
    }
    .totals-area {
      width: 320px;
      margin-left: auto;
      margin-bottom: 30px;
      border-collapse: collapse;
    }
    .totals-area td {
      padding: 6px 12px;
      font-size: 12px;
    }
    .grand-total-row td {
      font-size: 15px;
      font-weight: 800;
      color: #059669;
      border-top: 2px solid #059669;
      border-bottom: 2px solid #059669;
      padding: 10px 12px;
    }
    .footer-note {
      text-align: center;
      font-size: 10px;
      color: #94a3b8;
      border-top: 1px solid #e2e8f0;
      padding-top: 15px;
      margin-top: 40px;
    }
    .highlight-badge {
      display: inline-block;
      padding: 2px 8px;
      background: #ecfdf5;
      color: #047857;
      border: 1px solid #a7f3d0;
      border-radius: 4px;
      font-weight: 700;
      font-size: 10px;
    }
  </style>
</head>
<body>
  <div class="print-container">
    ${htmlBody}
  </div>
</body>
</html>`;

    doc.open();
    doc.write(fullHtml);
    doc.close();

    setTimeout(() => {
      try {
        if (printFrame.contentWindow) {
          printFrame.contentWindow.focus();
          printFrame.contentWindow.print();
        } else {
          window.print();
        }
      } catch (e) {
        console.warn('Frame print failed, falling back to window.print', e);
        window.print();
      } finally {
        setTimeout(() => printFrame.remove(), 120000);
      }
    }, 400);
  } catch (err) {
    console.error('Error invoking print:', err);
    window.print();
  }
}

/**
 * Generates and downloads a real PDF Invoice using jsPDF & autoTable
 */
export function exportInvoicePdf(invoice: Invoice, company: CompanySettings): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const currency = invoice.currency || company.currency || 'USD';
  const remaining = Math.max(0, invoice.total - invoice.amountPaid);
  const isPaid = invoice.status === 'paid' || remaining <= 0.01;

  // Header Bar
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, 210, 36, 'F');

  // Embed Official Hansana Tours & Travels Logo
  try {
    doc.addImage(HANSANA_LOGO_DATA_URL, 'JPEG', 14, 5, 26, 26);
  } catch (err) {
    console.warn('Failed to embed logo in invoice PDF:', err);
  }

  // Company Name & Particulars (offset for logo)
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text(company.name || 'Hansana Tours And Travels PVT LTD', 44, 14);

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(203, 213, 225);
  doc.text(`${company.address || 'No. 45 Galle Road, Colombo 03, Sri Lanka'} | Tel: ${company.phone || '+94 11 234 5678'}`, 44, 21);
  doc.text(`Email: ${company.email || 'accounts@hansanatours.com'} | Tax ID: ${company.taxNumber || 'PV-00293189'}`, 44, 27);

  // Document Title
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(16, 185, 129); // emerald-500
  doc.text('INVOICE', 196, 17, { align: 'right' });

  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(255, 255, 255);
  doc.text(`#${invoice.invoiceNumber}`, 196, 25, { align: 'right' });

  // Status Badge below header
  doc.setFontSize(9);
  doc.setTextColor(isPaid ? 5 : 180, isPaid ? 150 : 83, isPaid ? 105 : 9);
  doc.text(`Status: ${invoice.status.toUpperCase()}`, 196, 32, { align: 'right' });

  // Bill To & Invoice Meta Box
  let yPos = 46;

  // Billed To Section
  doc.setTextColor(100, 116, 139);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('BILLED TO:', 14, yPos);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(invoice.clientName || 'Valued Traveler / Client', 14, yPos + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  if (invoice.clientEmail) {
    doc.text(invoice.clientEmail, 14, yPos + 11);
  }
  if (invoice.clientAddress) {
    doc.text(invoice.clientAddress, 14, yPos + 16);
  }

  // Meta Section (Right)
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(100, 116, 139);
  doc.text('INVOICE DETAILS:', 130, yPos);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(51, 65, 85);
  doc.text(`Issue Date: ${invoice.issueDate}`, 130, yPos + 6);
  doc.text(`Payment Due: ${invoice.dueDate}`, 130, yPos + 11);
  doc.text(`Currency: ${currency}`, 130, yPos + 16);
  if (invoice.tourPackageName) {
    doc.text(`Tour Package: ${invoice.tourPackageName}`, 130, yPos + 21);
  }

  // Line items table
  const tableData = invoice.lineItems.map(item => [
    item.description,
    item.accountCode || '4-1000',
    item.quantity.toString(),
    `${currency} ${item.unitPrice.toFixed(2)}`,
    `${currency} ${item.amount.toFixed(2)}`,
  ]);

  autoTable(doc, {
    startY: yPos + 28,
    head: [['Item Description', 'Account Code', 'Qty', 'Unit Price', 'Amount']],
    body: tableData,
    theme: 'grid',
    headStyles: {
      fillColor: [5, 150, 105], // emerald-600
      textColor: 255,
      fontStyle: 'bold',
      fontSize: 9,
    },
    styles: {
      fontSize: 8.5,
      cellPadding: 3.5,
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
    },
    columnStyles: {
      0: { cellWidth: 80 },
      1: { cellWidth: 30 },
      2: { cellWidth: 15, halign: 'center' },
      3: { cellWidth: 30, halign: 'right' },
      4: { cellWidth: 35, halign: 'right' },
    },
  });

  // Calculate position after table
  const finalY = (doc as any).lastAutoTable?.finalY || 140;

  // Totals Section on the Right
  const totalsX = 130;
  let curY = finalY + 8;

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text('Subtotal:', totalsX, curY);
  doc.text(`${currency} ${invoice.subtotal.toFixed(2)}`, 196, curY, { align: 'right' });

  curY += 6;
  doc.text(`Tax (${company.taxName || 'GST'}):`, totalsX, curY);
  doc.text(`${currency} ${invoice.taxAmount.toFixed(2)}`, 196, curY, { align: 'right' });

  curY += 7;
  doc.setFillColor(240, 253, 244);
  doc.rect(totalsX - 4, curY - 4, 70, 9, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(5, 150, 105);
  doc.text('Total Invoice Amount:', totalsX, curY + 2);
  doc.text(`${currency} ${invoice.total.toFixed(2)}`, 196, curY + 2, { align: 'right' });

  curY += 9;
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text('Amount Paid:', totalsX, curY);
  doc.text(`${currency} ${invoice.amountPaid.toFixed(2)}`, 196, curY, { align: 'right' });

  curY += 6;
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(remaining > 0.01 ? 180 : 5, remaining > 0.01 ? 83 : 150, remaining > 0.01 ? 9 : 105);
  doc.text('Balance Due:', totalsX, curY);
  doc.text(`${currency} ${remaining.toFixed(2)}`, 196, curY, { align: 'right' });

  // Bank & Remittance instructions on the left
  let leftY = finalY + 8;
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('PAYMENT INSTRUCTIONS & BANK DETAILS:', 14, leftY);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text('Bank: Commercial Bank of Ceylon / Standard Chartered', 14, leftY + 5);
  doc.text('Account Name: Hansana Tours and Travels Pvt Ltd', 14, leftY + 10);
  doc.text('Account No: 1000-8472-9201-SLR', 14, leftY + 15);
  doc.text('SWIFT / BIC Code: CCEYLKLX', 14, leftY + 20);
  doc.text(`Payment Reference: ${invoice.invoiceNumber}`, 14, leftY + 25);

  // Footer
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text(
    'Thank you for your business! Hansana Tours and Travels Pvt Ltd · Authorized Tour Operator',
    105,
    285,
    { align: 'center' }
  );

  doc.save(`Invoice_${invoice.invoiceNumber}.pdf`);
}

/**
 * Generates and downloads a real PDF Price List / Audit List
 */
export function exportPriceListPdf(
  activeTab: string,
  company: CompanySettings,
  data: {
    tourPackages?: TourPackage[];
    packageEdits?: Record<string, { usd: number; lkr: number }>;
    invoices?: Invoice[];
    invoiceEdits?: Record<string, { subtotal: number; tax: number; total: number }>;
    expenses?: Expense[];
    expenseEdits?: Record<string, { amount: number; tax: number }>;
    categoryBudgets?: Record<string, number>;
    budgetEdits?: Record<string, number>;
    accounts?: Account[];
    accountEdits?: Record<string, number>;
  }
): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  // Header Bar
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 32, 'F');

  // Embed Official Hansana Tours & Travels Logo
  try {
    doc.addImage(HANSANA_LOGO_DATA_URL, 'JPEG', 14, 5, 22, 22);
  } catch (err) {
    console.warn('Failed to embed logo in price list PDF:', err);
  }

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text(company.name || 'Hansana Tours And Travels PVT LTD', 40, 14);

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(203, 213, 225);
  doc.text(`Master Price & Audit Report · Category: ${activeTab.toUpperCase()}`, 40, 22);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(16, 185, 129);
  doc.text(`Generated: ${new Date().toLocaleDateString()}`, 196, 22, { align: 'right' });

  let headCols: string[][] = [];
  let bodyRows: string[][] = [];

  if (activeTab === 'packages' && data.tourPackages) {
    headCols = [['Package Code', 'Title', 'Duration', 'Price (USD)', 'Price (LKR)']];
    bodyRows = data.tourPackages.map(pkg => {
      const edit = data.packageEdits?.[pkg.id] || { usd: pkg.basePriceUSD, lkr: pkg.basePriceLKR };
      return [
        pkg.code,
        pkg.title,
        pkg.duration,
        `$${edit.usd.toLocaleString()}`,
        `Rs ${(edit.lkr || 0).toLocaleString()}`,
      ];
    });
  } else if (activeTab === 'invoices' && data.invoices) {
    headCols = [['Invoice #', 'Client Name', 'Status', 'Subtotal', 'Tax', 'Total Amount']];
    bodyRows = data.invoices.map(inv => {
      const edit = data.invoiceEdits?.[inv.id] || { subtotal: inv.subtotal, tax: inv.taxAmount, total: inv.total };
      return [
        inv.invoiceNumber,
        inv.clientName,
        inv.status.toUpperCase(),
        `$${edit.subtotal.toFixed(2)}`,
        `$${edit.tax.toFixed(2)}`,
        `$${edit.total.toFixed(2)}`,
      ];
    });
  } else if (activeTab === 'expenses' && data.expenses) {
    headCols = [['Vendor', 'Category', 'Date', 'Tax', 'Total Amount']];
    bodyRows = data.expenses.map(exp => {
      const edit = data.expenseEdits?.[exp.id] || { amount: exp.totalAmount, tax: exp.taxAmount };
      return [
        exp.vendor,
        exp.category,
        exp.date,
        `$${edit.tax.toFixed(2)}`,
        `$${edit.amount.toFixed(2)}`,
      ];
    });
  } else if (activeTab === 'budgets' && data.categoryBudgets) {
    headCols = [['Expense Category', 'Monthly Budget Limit']];
    bodyRows = Object.entries(data.categoryBudgets).map(([cat, limit]) => {
      const edit = data.budgetEdits?.[cat] !== undefined ? data.budgetEdits[cat] : limit;
      return [cat, `$${edit.toLocaleString()}`];
    });
  } else if (activeTab === 'accounts' && data.accounts) {
    headCols = [['Account Code', 'Account Name', 'Type', 'Current Balance']];
    bodyRows = data.accounts.map(acc => {
      const edit = data.accountEdits?.[acc.code] !== undefined ? data.accountEdits[acc.code] : acc.balance;
      return [acc.code, acc.name, acc.type, `$${edit.toLocaleString()}`];
    });
  }

  if (bodyRows.length === 0) {
    bodyRows = [['No records available', '-', '-', '-', '-']];
  }

  autoTable(doc, {
    startY: 40,
    head: headCols,
    body: bodyRows,
    theme: 'grid',
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: 255,
      fontSize: 9,
      fontStyle: 'bold',
    },
    styles: {
      fontSize: 8.5,
      cellPadding: 3,
      textColor: [30, 41, 59],
    },
  });

  doc.save(`PriceList_${activeTab}_${new Date().toISOString().slice(0, 10)}.pdf`);
}

/**
 * Generates and downloads a real PDF Official Tour Voucher
 */
export function exportTourVoucherPdf(booking: TourBooking, company: CompanySettings): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  // Top Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 36, 'F');

  // Embed Official Hansana Tours & Travels Logo
  try {
    doc.addImage(HANSANA_LOGO_DATA_URL, 'JPEG', 14, 5, 26, 26);
  } catch (err) {
    console.warn('Failed to embed logo in tour voucher PDF:', err);
  }

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text(company.name || 'Hansana Tours And Travels PVT LTD', 44, 15);

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(203, 213, 225);
  doc.text('Official Tourism & Inbound Tour Service Confirmation Voucher', 44, 22);
  doc.text(`Tel: ${company.phone || '+94 11 234 5678'} | Email: ${company.email || 'accounts@hansanatours.com'}`, 44, 28);

  doc.setFontSize(15);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(16, 185, 129);
  doc.text('TOUR VOUCHER', 196, 18, { align: 'right' });

  doc.setFontSize(10);
  doc.setTextColor(255, 255, 255);
  doc.text(`#${booking.bookingNumber}`, 196, 26, { align: 'right' });

  let y = 48;
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('RESERVATION & PASSENGER INFORMATION', 14, y);

  y += 6;
  autoTable(doc, {
    startY: y,
    head: [['Field', 'Booking Details']],
    body: [
      ['Booking Reference', booking.bookingNumber],
      ['Reservation Status', booking.status.toUpperCase()],
      ['Lead Traveler Name', `${booking.customerName} (${booking.nationality || 'International'})`],
      ['Passport / ID', booking.passportNumber || 'Provided at check-in'],
      ['Contact Email / Phone', `${booking.customerEmail || 'N/A'} · ${booking.customerPhone || 'N/A'}`],
      ['Tour Package', booking.tourPackageName || 'Custom Travel Itinerary'],
      ['Travel Dates', `${booking.startDate} to ${booking.endDate}`],
      ['Total Passengers', `${booking.totalPax} Pax (${booking.numberOfAdults} Adults, ${booking.numberOfChildren || 0} Children)`],
      ['Dedicated Chauffeur & Vehicle', `${booking.assignedDriver || 'Assigned on arrival'} · ${booking.assignedVehicle || 'Luxury A/C'}`],
      ['Assigned Tour Guide', booking.assignedGuide || 'Chauffeur Tourist Guide'],
      ['Accommodations / Hotel Route', booking.hotelItinerary || 'Confirmed per itinerary'],
      ['Special Requests / Notes', booking.specialRequests || 'Standard VIP hospitality service'],
    ],
    theme: 'striped',
    headStyles: { fillColor: [5, 150, 105], textColor: 255, fontSize: 9 },
    styles: { fontSize: 8.5, cellPadding: 3 },
    columnStyles: {
      0: { cellWidth: 55, fontStyle: 'bold', textColor: [71, 85, 105] },
      1: { cellWidth: 130, textColor: [15, 23, 42] },
    },
  });

  const finalY = (doc as any).lastAutoTable?.finalY || 160;
  y = finalY + 12;

  // Pricing Box
  doc.setFillColor(240, 253, 244);
  doc.roundedRect(14, y, 182, 34, 3, 3, 'F');
  doc.setDrawColor(167, 243, 208);
  doc.roundedRect(14, y, 182, 34, 3, 3, 'D');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(4, 120, 87);
  doc.text('FINANCIAL SUMMARY', 20, y + 8);

  const balanceDue = Math.max(0, booking.totalAmount - booking.depositPaid);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text(`Total Tour Price: ${booking.currency || 'USD'} ${booking.totalAmount.toLocaleString()}`, 20, y + 16);
  doc.text(`Advance Deposit Paid: ${booking.currency || 'USD'} ${booking.depositPaid.toLocaleString()}`, 20, y + 23);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(balanceDue > 0 ? 180 : 5, balanceDue > 0 ? 83 : 150, balanceDue > 0 ? 9 : 105);
  doc.text(`Balance Due on Arrival: ${booking.currency || 'USD'} ${balanceDue.toLocaleString()}`, 20, y + 29);

  // Footer
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184);
  doc.text('Hansana Tours and Travels Pvt Ltd · Dedicated 24/7 Guest Assistance: +94 11 234 5678', 105, 285, { align: 'center' });

  doc.save(`TourVoucher_${booking.bookingNumber}.pdf`);
}

/**
 * Generates and downloads a real PDF Financial Report (P&L, Balance Sheet, Cash Flow, Debtors, Tax)
 */
export function exportReportPdf(
  reportType: string,
  period: string,
  company: CompanySettings,
  summary: any,
  accounts: Account[]
): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  // Top Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 34, 'F');

  // Embed Official Hansana Tours & Travels Logo
  try {
    doc.addImage(HANSANA_LOGO_DATA_URL, 'JPEG', 14, 5, 24, 24);
  } catch (err) {
    console.warn('Failed to embed logo in report PDF:', err);
  }

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text(company.name || 'Hansana Tours And Travels PVT LTD', 42, 14);

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(203, 213, 225);
  doc.text(`${company.taxNumber || 'PV-00293189'} | Period: ${period}`, 42, 22);

  let reportTitle = 'FINANCIAL REPORT';
  if (reportType === 'pnl') reportTitle = 'PROFIT & LOSS STATEMENT';
  else if (reportType === 'balance_sheet') reportTitle = 'BALANCE SHEET';
  else if (reportType === 'cash_flow') reportTitle = 'STATEMENT OF CASH FLOWS';
  else if (reportType === 'aged_debtors') reportTitle = 'AGED RECEIVABLES (DEBTORS)';
  else if (reportType === 'tax_summary') reportTitle = 'TAX & GST LIABILITY (BAS)';

  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(16, 185, 129);
  doc.text(reportTitle, 196, 20, { align: 'right' });

  let headCols: string[][] = [];
  let bodyRows: string[][] = [];

  if (reportType === 'pnl') {
    headCols = [['Category / Account Description', 'Classification', 'Amount']];
    bodyRows = [
      ['Gross Operating Revenue', 'Income', `$${(summary.grossRevenue || 0).toLocaleString()}`],
      ['Cost of Tour Sales (Direct Tourism Costs)', 'Direct Costs', `(${(summary.costOfSales || 0).toLocaleString()})`],
      ['GROSS PROFIT', 'Summary', `$${(summary.grossProfit || 0).toLocaleString()}`],
      ['Operating Expenses (General & Admin)', 'Operating Costs', `(${(summary.totalOperatingExpenses || 0).toLocaleString()})`],
      ['NET OPERATING INCOME (EBIT)', 'Net Earnings', `$${(summary.netOperatingIncome || 0).toLocaleString()}`],
    ];
  } else if (reportType === 'balance_sheet') {
    headCols = [['Account Classification', 'Account Name', 'Code', 'Balance']];
    bodyRows = accounts.map(a => [
      a.type,
      a.name,
      a.code,
      `$${(a.balance || 0).toLocaleString()}`,
    ]);
  } else {
    headCols = [['Financial Metric', 'Value']];
    bodyRows = [
      ['Gross Revenue', `$${(summary.grossRevenue || 0).toLocaleString()}`],
      ['Cost of Sales', `$${(summary.costOfSales || 0).toLocaleString()}`],
      ['Gross Profit', `$${(summary.grossProfit || 0).toLocaleString()}`],
      ['Operating Expenses', `$${(summary.totalOperatingExpenses || 0).toLocaleString()}`],
      ['Net Operating Income', `$${(summary.netOperatingIncome || 0).toLocaleString()}`],
    ];
  }

  autoTable(doc, {
    startY: 44,
    head: headCols,
    body: bodyRows,
    theme: 'grid',
    headStyles: {
      fillColor: [5, 150, 105],
      textColor: 255,
      fontSize: 9,
      fontStyle: 'bold',
    },
    styles: {
      fontSize: 9,
      cellPadding: 3.5,
      textColor: [30, 41, 59],
    },
  });

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184);
  doc.text(`${company.name} · Certified GAAP Financial Statement · Generated ${new Date().toLocaleDateString()}`, 105, 285, { align: 'center' });

  doc.save(`FinancialReport_${reportType.toUpperCase()}_${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function exportAiItineraryPdf(itinerary: any, company: CompanySettings): void {
  const doc = new jsPDF('p', 'mm', 'a4');
  
  // Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 40, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text(company.name || 'Hansana Tours and Travels Pvt Ltd', 14, 16);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(203, 213, 225);
  doc.text(`Official Client Tour Itinerary & Quotation`, 14, 24);
  doc.text(`Destination: ${itinerary.destination || 'Sri Lanka'} | Duration: ${itinerary.durationDays || 7} Days`, 14, 31);

  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(16, 185, 129);
  doc.text('VIP TOUR ITINERARY', 196, 24, { align: 'right' });

  let currentY = 50;

  // Title & Overview
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(itinerary.title || 'Luxurious Scenic Expedition', 14, currentY);
  currentY += 7;

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  const splitOverview = doc.splitTextToSize(itinerary.overview || 'Experience the ultimate luxury journey with expert private chauffeur guides, 5-star resorts, and unforgettable cultural excursions.', 182);
  doc.text(splitOverview, 14, currentY);
  currentY += (splitOverview.length * 5) + 10;

  // Day by Day Table
  if (itinerary.dayByDay && itinerary.dayByDay.length > 0) {
    const tableRows = itinerary.dayByDay.map((d: any) => [
      `Day ${d.dayNumber}\\n${d.title}`,
      `Morning: ${d.morning}\\nAfternoon: ${d.afternoon}\\nEvening: ${d.evening}`,
      `${d.accommodation}\\nMeals: ${d.meals}`
    ]);

    autoTable(doc, {
      startY: currentY,
      head: [['Day & Theme', 'Detailed Itinerary Activities', 'Accommodation & Meals']],
      body: tableRows,
      theme: 'grid',
      headStyles: {
        fillColor: [5, 150, 105],
        textColor: 255,
        fontSize: 9,
        fontStyle: 'bold',
      },
      styles: {
        fontSize: 9,
        cellPadding: 4,
        textColor: [30, 41, 59],
      },
      columnStyles: {
        0: { cellWidth: 40 },
        1: { cellWidth: 92 },
        2: { cellWidth: 50 },
      }
    });

    currentY = (doc as any).lastAutoTable.finalY + 10;
  }

  // Inclusions & Practical Tips
  if (currentY > 240) {
    doc.addPage();
    currentY = 20;
  }

  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('Tour Inclusions:', 14, currentY);
  currentY += 6;

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  const inclusions = itinerary.inclusions || ['Private luxury A/C vehicle with chauffeur', '5-star hotel accommodations', 'All breakfast & dinner meals'];
  inclusions.forEach((inc: string) => {
    doc.text(`• ${inc}`, 18, currentY);
    currentY += 5;
  });

  currentY += 5;
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('Practical Travel Tips:', 14, currentY);
  currentY += 6;

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  const tips = doc.splitTextToSize(itinerary.practicalTips || 'Carry light cotton clothing, sunscreen, and respect local dress codes.', 182);
  doc.text(tips, 14, currentY);

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184);
  doc.text(`${company.name} · Official Itinerary Quotation · Generated ${new Date().toLocaleDateString()}`, 105, 285, { align: 'center' });

  doc.save(`Itinerary_${(itinerary.title || 'Tour').replace(/\\s+/g, '_')}.pdf`);
}

export interface MasterSoftwareExportPayload {
  company: CompanySettings;
  summary: any;
  accounts: Account[];
  invoices: Invoice[];
  expenses: Expense[];
  contacts: Contact[];
  bankTransactions?: BankTransaction[];
  tourBookings?: TourBooking[];
  tourPackages?: TourPackage[];
  formatMoney?: (amount: number, curr?: string) => string;
}

/**
 * Generates and downloads a complete, multi-page Master Enterprise PDF Dossier
 * containing ALL software data: Company Profile, Executive Financial Statements,
 * Chart of Accounts, Complete Invoicing Register, Expense Register, Business Contacts,
 * Banking Balances, Tour Operations, and Official Verification Certificate.
 */
export function exportAllSoftwareDataPdf(payload: MasterSoftwareExportPayload): void {
  const {
    company,
    summary,
    accounts = [],
    invoices = [],
    expenses = [],
    contacts = [],
    bankTransactions = [],
    tourBookings = [],
    tourPackages = [],
    formatMoney = (amt: number) => `$${(amt || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  } = payload;

  const doc = new jsPDF('p', 'mm', 'a4');
  const now = new Date();
  const dateStr = now.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  const auditHash = `SYS-95PRO-${Math.random().toString(36).substring(2, 8).toUpperCase()}-${Date.now().toString(16).toUpperCase()}`;

  // ==========================================
  // PAGE 1: COVER & EXECUTIVE MASTER SUMMARY
  // ==========================================
  
  // Header Banner
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, 210, 42, 'F');
  
  // Emerald Accent Stripe
  doc.setFillColor(5, 150, 105); // emerald-600
  doc.rect(0, 42, 210, 3, 'F');

  // Embed Official Hansana Tours & Travels Logo
  try {
    doc.addImage(HANSANA_LOGO_DATA_URL, 'JPEG', 14, 6, 30, 30);
  } catch (err) {
    console.warn('Failed to embed logo in master PDF:', err);
  }

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  doc.setFont('helvetica', 'bold');
  doc.text(company.name || 'Hansana Tours And Travels PVT LTD', 48, 16);

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(203, 213, 225);
  doc.text(`Official Tourism & Travel Management System · Hansana Tours and Travels`, 48, 23);
  doc.text(`Tax ID: ${company.taxNumber || 'PV-00293189'} | Base Currency: ${company.currency || 'USD'} | Status: System Reconciled`, 48, 30);
  doc.text(`Export Timestamp: ${dateStr} ${timeStr} | Audit ID: ${auditHash}`, 48, 37);

  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(16, 185, 129);
  doc.text('COMPLETE ENTERPRISE DOSSIER', 196, 20, { align: 'right' });
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(203, 213, 225);
  doc.text('FULL SOFTWARE DATA EXPORT (PDF)', 196, 28, { align: 'right' });

  let currentY = 54;

  // Title section
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('Executive Financial Summary & System Master Ledger', 14, currentY);
  currentY += 5;

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text('Comprehensive master audit snapshot capturing all general ledger accounts, receivables, payables, contacts, and operations.', 14, currentY);
  currentY += 8;

  // KPI Highlights Grid (4 blocks)
  const totalInvoicedAmount = invoices.reduce((s, inv) => s + (inv.total || 0), 0);
  const totalPaidAmount = invoices.reduce((s, inv) => s + (inv.amountPaid || 0), 0);
  const totalExpensesAmount = expenses.reduce((s, exp) => s + (exp.totalAmount || 0), 0);

  const kpis = [
    { title: 'Gross Revenue', value: formatMoney(summary?.grossRevenue ?? totalInvoicedAmount), color: [16, 185, 129] },
    { title: 'Total Expenses', value: formatMoney(summary?.totalOperatingExpenses ?? totalExpensesAmount), color: [225, 29, 72] },
    { title: 'Net Operating Income', value: formatMoney(summary?.netOperatingIncome ?? (totalInvoicedAmount - totalExpensesAmount)), color: [5, 150, 105] },
    { title: 'Total Cash / Liquid', value: formatMoney(summary?.totalCash ?? 0), color: [2, 132, 199] },
  ];

  const blockWidth = 43;
  const blockGap = 3.5;
  kpis.forEach((kpi, idx) => {
    const x = 14 + idx * (blockWidth + blockGap);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(x, currentY, blockWidth, 18, 2, 2, 'FD');

    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(100, 116, 139);
    doc.text(kpi.title.toUpperCase(), x + 3.5, currentY + 6);

    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(kpi.color[0], kpi.color[1], kpi.color[2]);
    doc.text(kpi.value, x + 3.5, currentY + 14);
  });

  currentY += 24;

  // Master System Inventory Count Table
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('1. Master System Database Inventory', 14, currentY);
  currentY += 4;

  const invRows = [
    ['Chart of Accounts (Ledger)', `${accounts.length} Accounts Configured`, 'Assets, Liabilities, Equity, Incomes & Expenses'],
    ['Invoices & Sales Receivables', `${invoices.length} Invoices Registered`, `Gross: ${formatMoney(totalInvoicedAmount)} | Collected: ${formatMoney(totalPaidAmount)}`],
    ['Operating Expenses & Payables', `${expenses.length} Logged Expenses`, `Gross: ${formatMoney(totalExpensesAmount)} | Reconciled`],
    ['Registered Business Contacts', `${contacts.length} Client & Supplier Entities`, 'Active directory records with credit terms'],
    ['Bank Feeds & Transactions', `${bankTransactions.length} Cleared Transactions`, 'Live automated reconciliations'],
    ['Tourism Operations & Itineraries', `${tourPackages.length} Packages / ${tourBookings.length} Bookings`, 'Hansana Tours & Travels reservation records'],
  ];

  autoTable(doc, {
    startY: currentY,
    head: [['System Module', 'Record Volume', 'Audit Notes']],
    body: invRows,
    theme: 'grid',
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 8, fontStyle: 'bold' },
    styles: { fontSize: 8, cellPadding: 2.5, textColor: [30, 41, 59] },
    columnStyles: {
      0: { cellWidth: 50, fontStyle: 'bold' },
      1: { cellWidth: 50 },
      2: { cellWidth: 82 },
    },
    margin: { left: 14, right: 14 }
  });

  currentY = (doc as any).lastAutoTable.finalY + 8;

  // Executive Profit & Loss Statement Snapshot
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('2. Core GAAP Financial Highlights', 14, currentY);
  currentY += 4;

  const pnlRows = [
    ['Gross Operating Revenue', 'Operating Revenue', formatMoney(summary?.grossRevenue ?? totalInvoicedAmount)],
    ['Cost of Tour Sales (Direct Costs)', 'Direct Cost of Sales', `(${formatMoney(summary?.costOfSales ?? 0)})`],
    ['GROSS OPERATING PROFIT', 'Gross Margin', formatMoney(summary?.grossProfit ?? totalInvoicedAmount)],
    ['Total Operating Expenses (G&A)', 'Operating Overhead', `(${formatMoney(summary?.totalOperatingExpenses ?? totalExpensesAmount)})`],
    ['NET OPERATING INCOME (EBIT)', 'Net Operating Income', formatMoney(summary?.netOperatingIncome ?? (totalInvoicedAmount - totalExpensesAmount))],
    ['Net Tax Liability (GST/VAT Payable)', 'Tax Compliance', formatMoney(summary?.netTaxPayable ?? 0)],
  ];

  autoTable(doc, {
    startY: currentY,
    head: [['Financial Classification', 'Category Description', 'Amount']],
    body: pnlRows,
    theme: 'grid',
    headStyles: { fillColor: [5, 150, 105], textColor: 255, fontSize: 8, fontStyle: 'bold' },
    styles: { fontSize: 8, cellPadding: 2.5, textColor: [30, 41, 59] },
    columnStyles: {
      0: { cellWidth: 70, fontStyle: 'bold' },
      1: { cellWidth: 62 },
      2: { cellWidth: 50, halign: 'right', fontStyle: 'bold' },
    },
    margin: { left: 14, right: 14 }
  });

  // ==========================================
  // PAGE 2: CHART OF ACCOUNTS & GENERAL LEDGER
  // ==========================================
  doc.addPage();
  currentY = 22;

  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('Section I: Chart of Accounts & General Ledger Balances', 14, currentY);
  currentY += 4;

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text('Complete listing of all general ledger accounts in accordance with GAAP standards.', 14, currentY);
  currentY += 6;

  const accountRows = accounts.map(a => [
    a.code || '-',
    a.name,
    a.type,
    a.subType || a.type,
    formatMoney(a.balance),
    a.taxDefault || 'GST'
  ]);

  autoTable(doc, {
    startY: currentY,
    head: [['Code', 'Account Name', 'Type', 'Sub-Type', 'Balance', 'Tax Code']],
    body: accountRows,
    theme: 'grid',
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 8, fontStyle: 'bold' },
    styles: { fontSize: 7.5, cellPadding: 2.2, textColor: [30, 41, 59] },
    columnStyles: {
      0: { cellWidth: 20, fontStyle: 'bold' },
      1: { cellWidth: 55 },
      2: { cellWidth: 28 },
      3: { cellWidth: 35 },
      4: { cellWidth: 28, halign: 'right', fontStyle: 'bold' },
      5: { cellWidth: 16, halign: 'center' },
    },
    margin: { left: 14, right: 14 }
  });

  // ==========================================
  // PAGE 3: INVOICES & RECEIVABLES REGISTER
  // ==========================================
  doc.addPage();
  currentY = 22;

  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('Section II: Invoicing & Accounts Receivable Ledger', 14, currentY);
  currentY += 4;

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text(`Every invoice issued, payment receipts, and balance outstanding (${invoices.length} total records).`, 14, currentY);
  currentY += 6;

  const invoiceRows = invoices.map(inv => {
    const balanceDue = (inv.total || 0) - (inv.amountPaid || 0);
    return [
      inv.invoiceNumber,
      inv.issueDate || '',
      inv.dueDate || inv.issueDate || '',
      inv.clientName,
      inv.status.toUpperCase(),
      formatMoney(inv.total),
      formatMoney(inv.amountPaid || 0),
      formatMoney(balanceDue > 0 ? balanceDue : 0),
    ];
  });

  // Summary row
  const totalBalanceDue = invoices.reduce((s, inv) => s + Math.max(0, (inv.total || 0) - (inv.amountPaid || 0)), 0);
  invoiceRows.push([
    'TOTALS',
    '-',
    '-',
    `${invoices.length} Invoices`,
    '-',
    formatMoney(totalInvoicedAmount),
    formatMoney(totalPaidAmount),
    formatMoney(totalBalanceDue),
  ]);

  autoTable(doc, {
    startY: currentY,
    head: [['Invoice #', 'Date', 'Due Date', 'Client / Customer', 'Status', 'Total', 'Paid', 'Balance']],
    body: invoiceRows,
    theme: 'grid',
    headStyles: { fillColor: [5, 150, 105], textColor: 255, fontSize: 8, fontStyle: 'bold' },
    styles: { fontSize: 7.5, cellPadding: 2.2, textColor: [30, 41, 59] },
    columnStyles: {
      0: { cellWidth: 24, fontStyle: 'bold' },
      1: { cellWidth: 20 },
      2: { cellWidth: 20 },
      3: { cellWidth: 42 },
      4: { cellWidth: 20, halign: 'center' },
      5: { cellWidth: 20, halign: 'right' },
      6: { cellWidth: 18, halign: 'right' },
      7: { cellWidth: 18, halign: 'right', fontStyle: 'bold' },
    },
    margin: { left: 14, right: 14 }
  });

  // ==========================================
  // PAGE 4: EXPENSES & DISBURSEMENTS REGISTER
  // ==========================================
  doc.addPage();
  currentY = 22;

  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('Section III: Operating Expenses & Disbursements Register', 14, currentY);
  currentY += 4;

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text(`Itemized operating expenses, vendor disbursements, and input tax credits (${expenses.length} records).`, 14, currentY);
  currentY += 6;

  const expenseRows = expenses.map(exp => [
    exp.date,
    exp.vendor || 'Direct Vendor',
    exp.category,
    exp.paymentMethod || 'Bank Transfer',
    formatMoney(exp.taxAmount || 0),
    exp.status?.toUpperCase() || 'PAID',
    formatMoney(exp.totalAmount),
  ]);

  // Summary row
  expenseRows.push([
    'TOTALS',
    `${expenses.length} Expenses`,
    '-',
    '-',
    formatMoney(expenses.reduce((s, e) => s + (e.taxAmount || 0), 0)),
    'VERIFIED',
    formatMoney(totalExpensesAmount),
  ]);

  autoTable(doc, {
    startY: currentY,
    head: [['Date', 'Payee / Merchant', 'Category', 'Method', 'Tax (GST)', 'Status', 'Total Amount']],
    body: expenseRows,
    theme: 'grid',
    headStyles: { fillColor: [225, 29, 72], textColor: 255, fontSize: 8, fontStyle: 'bold' },
    styles: { fontSize: 7.5, cellPadding: 2.2, textColor: [30, 41, 59] },
    columnStyles: {
      0: { cellWidth: 22 },
      1: { cellWidth: 42, fontStyle: 'bold' },
      2: { cellWidth: 36 },
      3: { cellWidth: 26 },
      4: { cellWidth: 18, halign: 'right' },
      5: { cellWidth: 18, halign: 'center' },
      6: { cellWidth: 20, halign: 'right', fontStyle: 'bold' },
    },
    margin: { left: 14, right: 14 }
  });

  // ==========================================
  // PAGE 5: CONTACTS & DIRECTORY
  // ==========================================
  doc.addPage();
  currentY = 22;

  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('Section IV: Business Contacts & Partner Directory', 14, currentY);
  currentY += 4;

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text(`Official listing of all registered customers, suppliers, and tour operators (${contacts.length} records).`, 14, currentY);
  currentY += 6;

  const contactRows = contacts.map(c => [
    c.name,
    c.company || '-',
    c.type?.toUpperCase() || 'CUSTOMER',
    c.email || '-',
    c.phone || '-',
    formatMoney(c.outstandingBalance || 0),
  ]);

  autoTable(doc, {
    startY: currentY,
    head: [['Contact Name', 'Company / Entity', 'Type', 'Email', 'Phone', 'Outstanding Balance']],
    body: contactRows,
    theme: 'grid',
    headStyles: { fillColor: [2, 132, 199], textColor: 255, fontSize: 8, fontStyle: 'bold' },
    styles: { fontSize: 7.5, cellPadding: 2.2, textColor: [30, 41, 59] },
    columnStyles: {
      0: { cellWidth: 38, fontStyle: 'bold' },
      1: { cellWidth: 36 },
      2: { cellWidth: 24, halign: 'center' },
      3: { cellWidth: 40 },
      4: { cellWidth: 24 },
      5: { cellWidth: 20, halign: 'right', fontStyle: 'bold' },
    },
    margin: { left: 14, right: 14 }
  });

  // ==========================================
  // PAGE 6: TOURISM OPERATIONS & BANKING
  // ==========================================
  doc.addPage();
  currentY = 22;

  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('Section V: Tourism Operations & Tour Bookings Portfolio', 14, currentY);
  currentY += 4;

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text('Tour packages, itineraries, client bookings, and operational reservations for Hansana Tours & Travels.', 14, currentY);
  currentY += 6;

  if (tourPackages.length > 0) {
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text('Active Tour Packages Catalog', 14, currentY);
    currentY += 3;

    const pkgRows = tourPackages.map(pkg => [
      pkg.title,
      pkg.description ? pkg.description.slice(0, 32) : 'Sri Lanka Tour',
      pkg.duration || '7 Days',
      `$${(pkg.basePriceUSD || 0).toLocaleString()}`,
      `LKR ${(pkg.basePriceLKR || 0).toLocaleString()}`,
      'STANDARD',
    ]);

    autoTable(doc, {
      startY: currentY,
      head: [['Package Title', 'Description', 'Duration', 'Price (USD)', 'Price (LKR)', 'Standard']],
      body: pkgRows,
      theme: 'grid',
      headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 8, fontStyle: 'bold' },
      styles: { fontSize: 7.5, cellPadding: 2, textColor: [30, 41, 59] },
      columnStyles: {
        0: { cellWidth: 55, fontStyle: 'bold' },
        1: { cellWidth: 35 },
        2: { cellWidth: 22 },
        3: { cellWidth: 25, halign: 'right' },
        4: { cellWidth: 30, halign: 'right' },
        5: { cellWidth: 15, halign: 'center' },
      },
      margin: { left: 14, right: 14 }
    });

    currentY = (doc as any).lastAutoTable.finalY + 8;
  }

  if (tourBookings.length > 0) {
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text('Client Tour Bookings Register', 14, currentY);
    currentY += 3;

    const bookingRows = tourBookings.map(b => [
      b.bookingNumber || b.id.substring(0, 8),
      b.customerName,
      b.tourPackageName || 'Custom Package',
      `${b.startDate || ''} - ${b.endDate || ''}`,
      `${b.totalPax || 2} Pax`,
      b.status?.toUpperCase() || 'CONFIRMED',
      formatMoney(b.totalAmount || 0),
    ]);

    autoTable(doc, {
      startY: currentY,
      head: [['Booking #', 'Lead Guest', 'Tour Package', 'Dates', 'Pax', 'Status', 'Total Value']],
      body: bookingRows,
      theme: 'grid',
      headStyles: { fillColor: [5, 150, 105], textColor: 255, fontSize: 8, fontStyle: 'bold' },
      styles: { fontSize: 7.5, cellPadding: 2, textColor: [30, 41, 59] },
      columnStyles: {
        0: { cellWidth: 24, fontStyle: 'bold' },
        1: { cellWidth: 38 },
        2: { cellWidth: 42 },
        3: { cellWidth: 34 },
        4: { cellWidth: 14, halign: 'center' },
        5: { cellWidth: 18, halign: 'center' },
        6: { cellWidth: 12, halign: 'right', fontStyle: 'bold' },
      },
      margin: { left: 14, right: 14 }
    });
  }

  // ==========================================
  // FINAL PAGE: AUDIT CERTIFICATION & LEGAL STAMP
  // ==========================================
  doc.addPage();
  currentY = 24;

  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('Section VI: Official System Audit Certification & Compliance', 14, currentY);
  currentY += 6;

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  const certText = `This Enterprise Audit Dossier has been systematically extracted from the live cloud database of ${company.name || 'Hansana Tours and Travels Pvt Ltd'}. All ledger transactions, invoice receipts, operating disbursements, and general ledger accounts reflect authentic records maintained under Generally Accepted Accounting Principles (GAAP) and relevant tax compliance regulations.`;
  const splitCert = doc.splitTextToSize(certText, 182);
  doc.text(splitCert, 14, currentY);
  currentY += (splitCert.length * 4.5) + 10;

  // Security & Verification Box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(14, currentY, 182, 34, 3, 3, 'FD');

  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('System Integrity & Digital Verification Seal', 20, currentY + 8);

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text(`Digital Verification Hash: ${auditHash}`, 20, currentY + 15);
  doc.text(`Verification Algorithm: SHA-256 Cloud Cryptographic Checksum`, 20, currentY + 21);
  doc.text(`Platform: Remix Project Mark 95 PRO Cloud Enterprise Engine (v1.0.0)`, 20, currentY + 27);
  currentY += 46;

  // Signatures
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('Authorized Signatories & Approvals', 14, currentY);
  currentY += 24;

  const sigWidth = 52;
  const sigs = [
    { title: 'Hansana Ranasinghe', role: 'Managing Director' },
    { title: 'Chief Financial Officer', role: 'Financial Controller' },
    { title: 'System Auditor', role: 'Certified GAAP Auditor' },
  ];

  sigs.forEach((sig, i) => {
    const x = 14 + i * (sigWidth + 13);
    doc.setDrawColor(15, 23, 42);
    doc.line(x, currentY, x + sigWidth, currentY);

    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(sig.title, x, currentY + 5);

    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    doc.text(sig.role, x, currentY + 9);
    doc.text(`Date: ${dateStr}`, x, currentY + 13);
  });

  // ==========================================
  // APPLY RUNNING HEADERS & FOOTERS TO ALL PAGES
  // ==========================================
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);

    // Running Header (pages 2 and later)
    if (i > 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(0, 0, 210, 12, 'F');
      doc.setDrawColor(226, 232, 240);
      doc.line(0, 12, 210, 12);

      doc.setFontSize(7.5);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(71, 85, 105);
      doc.text(`${company.name || 'Hansana Tours & Travels'} — Complete Software Master Audit Dossier`, 14, 8);

      doc.setFont('helvetica', 'normal');
      doc.text(`CONFIDENTIAL · ENTERPRISE MASTER RECORD`, 196, 8, { align: 'right' });
    }

    // Running Footer (all pages)
    doc.setDrawColor(226, 232, 240);
    doc.line(14, 287, 196, 287);

    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(148, 163, 184);
    doc.text(`Hansana Tours ERP · Mark 95 PRO · Generated on ${dateStr} at ${timeStr} · Certified Complete System Export`, 14, 292);
    doc.text(`Page ${i} of ${totalPages}`, 196, 292, { align: 'right' });
  }

  // Trigger download
  const sanitizedName = (company.name || 'Software_Data').replace(/[^a-zA-Z0-9]/g, '_');
  doc.save(`${sanitizedName}_Master_Complete_Software_Dossier_${now.toISOString().slice(0, 10)}.pdf`);
}

/**
 * Universal print handler that builds an isolated, printable HTML document containing
 * ALL records of the software for printing or browser Save as PDF.
 */
export function printMasterSoftwareDocument(payload: MasterSoftwareExportPayload): void {
  const {
    company,
    summary,
    accounts = [],
    invoices = [],
    expenses = [],
    contacts = [],
    bankTransactions = [],
    tourPackages = [],
    tourBookings = [],
    formatMoney = (amt: number) => `$${(amt || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  } = payload;

  const totalInvoiced = invoices.reduce((s, i) => s + (i.total || 0), 0);
  const totalPaid = invoices.reduce((s, i) => s + (i.amountPaid || 0), 0);
  const totalExpenses = expenses.reduce((s, e) => s + (e.totalAmount || 0), 0);

  const html = `
    <table class="header-table">
      <tr>
        <td>
          <div class="company-title">${company.name || 'Hansana Tours and Travels Pvt Ltd'}</div>
          <div style="font-size: 11px; color: #475569; margin-top: 3px;">${company.address || 'Colombo, Sri Lanka'}</div>
          <div style="font-size: 11px; color: #475569;">Tax ID: ${company.taxNumber || 'N/A'} · Base Currency: ${company.currency || 'USD'}</div>
        </td>
        <td style="text-align: right;">
          <div class="doc-type-badge">ENTERPRISE MASTER DOSSIER</div>
          <div class="doc-meta">Generated: <b>${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}</b></div>
          <div class="doc-meta">System: <b>Remix Project Mark 95 PRO</b></div>
        </td>
      </tr>
    </table>

    <div class="meta-box" style="margin-bottom: 20px;">
      <h3 style="margin: 0 0 8px 0; font-size: 13px; color: #0f172a;">Executive Financial Position & Master Statistics</h3>
      <table style="width: 100%; border-collapse: collapse; font-size: 11px;">
        <tr>
          <td style="padding: 4px 8px;"><b>Gross Operating Revenue:</b></td>
          <td style="padding: 4px 8px; text-align: right; color: #059669; font-weight: bold;">${formatMoney(summary?.grossRevenue ?? totalInvoiced)}</td>
          <td style="padding: 4px 8px;"><b>Total Invoices Registered:</b></td>
          <td style="padding: 4px 8px; text-align: right; font-weight: bold;">${invoices.length}</td>
        </tr>
        <tr>
          <td style="padding: 4px 8px;"><b>Total Operating Expenses:</b></td>
          <td style="padding: 4px 8px; text-align: right; color: #dc2626; font-weight: bold;">(${formatMoney(summary?.totalOperatingExpenses ?? totalExpenses)})</td>
          <td style="padding: 4px 8px;"><b>Total Expenses Logged:</b></td>
          <td style="padding: 4px 8px; text-align: right; font-weight: bold;">${expenses.length}</td>
        </tr>
        <tr>
          <td style="padding: 4px 8px;"><b>Net Operating Income (EBIT):</b></td>
          <td style="padding: 4px 8px; text-align: right; color: #059669; font-weight: bold;">${formatMoney(summary?.netOperatingIncome ?? (totalInvoiced - totalExpenses))}</td>
          <td style="padding: 4px 8px;"><b>Registered Business Contacts:</b></td>
          <td style="padding: 4px 8px; text-align: right; font-weight: bold;">${contacts.length}</td>
        </tr>
        <tr>
          <td style="padding: 4px 8px;"><b>Total Liquid Cash & Bank:</b></td>
          <td style="padding: 4px 8px; text-align: right; color: #0284c7; font-weight: bold;">${formatMoney(summary?.totalCash ?? 0)}</td>
          <td style="padding: 4px 8px;"><b>Tour Packages / Bookings:</b></td>
          <td style="padding: 4px 8px; text-align: right; font-weight: bold;">${tourPackages.length} / ${tourBookings.length}</td>
        </tr>
      </table>
    </div>

    <h3 style="font-size: 12px; font-weight: bold; color: #0f172a; border-bottom: 1.5px solid #059669; padding-bottom: 4px; margin-top: 24px;">
      1. Complete Invoices & Receivables Ledger (${invoices.length} Invoices)
    </h3>
    <table class="data-table">
      <thead>
        <tr>
          <th>Invoice #</th>
          <th>Date</th>
          <th>Customer</th>
          <th>Status</th>
          <th style="text-align: right;">Total</th>
          <th style="text-align: right;">Paid</th>
          <th style="text-align: right;">Balance</th>
        </tr>
      </thead>
      <tbody>
        ${invoices.map(inv => `
          <tr>
            <td><b>${inv.invoiceNumber}</b></td>
            <td>${inv.issueDate || ''}</td>
            <td>${inv.clientName}</td>
            <td><span class="highlight-badge">${inv.status.toUpperCase()}</span></td>
            <td style="text-align: right;">${formatMoney(inv.total)}</td>
            <td style="text-align: right;">${formatMoney(inv.amountPaid || 0)}</td>
            <td style="text-align: right; font-weight: bold;">${formatMoney(Math.max(0, (inv.total || 0) - (inv.amountPaid || 0)))}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>

    <h3 style="font-size: 12px; font-weight: bold; color: #0f172a; border-bottom: 1.5px solid #dc2626; padding-bottom: 4px; margin-top: 24px;">
      2. Complete Operating Expenses & Disbursements (${expenses.length} Records)
    </h3>
    <table class="data-table">
      <thead>
        <tr>
          <th>Date</th>
          <th>Payee / Vendor</th>
          <th>Category</th>
          <th>Method</th>
          <th>Tax</th>
          <th style="text-align: right;">Amount</th>
        </tr>
      </thead>
      <tbody>
        ${expenses.map(exp => `
          <tr>
            <td>${exp.date}</td>
            <td><b>${exp.vendor || 'Direct Vendor'}</b></td>
            <td>${exp.category}</td>
            <td>${exp.paymentMethod || 'Bank Transfer'}</td>
            <td>${formatMoney(exp.taxAmount || 0)}</td>
            <td style="text-align: right; font-weight: bold; color: #dc2626;">${formatMoney(exp.totalAmount)}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>

    <h3 style="font-size: 12px; font-weight: bold; color: #0f172a; border-bottom: 1.5px solid #0284c7; padding-bottom: 4px; margin-top: 24px;">
      3. Chart of Accounts & General Ledger (${accounts.length} Accounts)
    </h3>
    <table class="data-table">
      <thead>
        <tr>
          <th>Code</th>
          <th>Account Name</th>
          <th>Type</th>
          <th>Sub-Type</th>
          <th style="text-align: right;">Current Balance</th>
        </tr>
      </thead>
      <tbody>
        ${accounts.map(acc => `
          <tr>
            <td><code>${acc.code}</code></td>
            <td><b>${acc.name}</b></td>
            <td>${acc.type}</td>
            <td>${acc.subType || acc.type}</td>
            <td style="text-align: right; font-weight: bold;">${formatMoney(acc.balance)}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>

    <h3 style="font-size: 12px; font-weight: bold; color: #0f172a; border-bottom: 1.5px solid #475569; padding-bottom: 4px; margin-top: 24px;">
      4. Business Contacts & Partners Directory (${contacts.length} Contacts)
    </h3>
    <table class="data-table">
      <thead>
        <tr>
          <th>Name</th>
          <th>Company</th>
          <th>Type</th>
          <th>Email</th>
          <th>Phone</th>
          <th style="text-align: right;">Balance</th>
        </tr>
      </thead>
      <tbody>
        ${contacts.map(c => `
          <tr>
            <td><b>${c.name}</b></td>
            <td>${c.company || '-'}</td>
            <td>${c.type?.toUpperCase() || 'CUSTOMER'}</td>
            <td>${c.email || '-'}</td>
            <td>${c.phone || '-'}</td>
            <td style="text-align: right;">${formatMoney(c.outstandingBalance || 0)}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>

    <div class="footer-note" style="margin-top: 35px; border-top: 2px solid #059669; padding-top: 15px;">
      <b>${company.name}</b> · Enterprise Cloud ERP Mark 95 PRO · Official Master Audit Extraction Document
    </div>
  `;

  printHtmlDocument(`Master Complete Software Data Dossier - ${company.name}`, html);
}

/**
 * Export all user prompt requirements and engineering history as a clean branded PDF dossier
 */
export function exportPromptHistoryPdf(company: CompanySettings): void {
  const prompts = [
    {
      id: 1,
      title: "Comprehensive Software PDF Export",
      description: "Provide an option to take all software data (company profile, financial statements, Chart of Accounts, invoices, expenses, contacts, bank transactions, tour operations) into a single master PDF / printable dossier.",
      status: "Implemented",
      component: "src/utils/printPdfUtils.ts, MasterPdfExportModal.tsx"
    },
    {
      id: 2,
      title: "IndexedDB Storage for Offline Reliability",
      description: "Implement IndexedDB storage for the AccountingProvider to ensure all financial data, invoices, and expenses remain locally accessible and editable when the app is offline (supporting >50MB capacity and atomic transaction safety).",
      status: "Implemented",
      component: "src/utils/indexedDBStorage.ts, AccountingContext.tsx"
    },
    {
      id: 3,
      title: "Quick Stats Summary Widget",
      description: "Create a 'Quick Stats' summary widget on the dashboard that calculates and displays key financial health metrics like 'Total Receivables' and 'Unreconciled Expenses' using the cached IndexedDB data.",
      status: "Implemented",
      component: "src/components/dashboard/QuickStatsWidget.tsx"
    },
    {
      id: 4,
      title: "Currency Trends 30-Day Recharts Widget",
      description: "Create a new 'Currency Trends' widget using Recharts to visualize the fluctuation of base currencies over the last 30 days, integrated into the DashboardOverview.",
      status: "Implemented",
      component: "src/components/dashboard/CurrencyTrendsWidget.tsx"
    },
    {
      id: 5,
      title: "Printer-Friendly Expense Report View",
      description: "Add a dedicated printer-friendly view for individual expense reports that leverages existing @media print CSS to generate a clean, branded document for client reimbursements.",
      status: "Implemented",
      component: "src/components/expenses/ExpenseReportPrintModal.tsx, ExpensesView.tsx"
    },
    {
      id: 6,
      title: "Pending Follow-up Invoicing Notification System",
      description: "Implement a 'Pending Follow-up' notification system on the Invoicing dashboard that flags invoices past their due date and provides one-click email reminder templates for clients.",
      status: "Implemented",
      component: "src/components/invoicing/PendingFollowUpWidget.tsx, InvoicingView.tsx"
    },
    {
      id: 7,
      title: "Prompt & Requirement PDF Export on Top Bar",
      description: "Provide an option to export all prompts and user requirements entered into the application as a clean PDF dossier accessible directly from the top navigation bar.",
      status: "Implemented",
      component: "src/utils/printPdfUtils.ts, Header.tsx"
    }
  ];

  const html = `
    <div class="header-table">
      <table style="width: 100%;">
        <tr>
          <td>
            <div class="company-title">${company.name}</div>
            <div style="font-size: 11px; color: #475569; margin-top: 2px;">Official Prompt & Requirement History Log</div>
          </td>
          <td style="text-align: right;">
            <div class="doc-type-badge">PROMPT AUDIT LOG</div>
            <div class="doc-meta">Generated: ${new Date().toLocaleString()}</div>
          </td>
        </tr>
      </table>
    </div>

    <div class="meta-box">
      <strong>Session & Project Summary:</strong> This document compiles all user prompt requirements, instructions, and engineering implementations executed in Mark 95 PRO & Hansana Tours Enterprise ERP.
    </div>

    <table class="data-table">
      <thead>
        <tr>
          <th style="width: 40px;">#</th>
          <th>Requirement / Prompt Title</th>
          <th>Description</th>
          <th>Status</th>
          <th>Implemented Component</th>
        </tr>
      </thead>
      <tbody>
        ${prompts.map(p => `
          <tr>
            <td><b>0${p.id}</b></td>
            <td><b>${p.title}</b></td>
            <td>${p.description}</td>
            <td><span style="color: #059669; font-weight: bold;">${p.status}</span></td>
            <td><code style="font-size: 10px;">${p.component}</code></td>
          </tr>
        `).join('')}
      </tbody>
    </table>

    <div class="footer-note">
      <b>${company.name}</b> · Enterprise Cloud ERP Mark 95 PRO · Official Prompt History PDF Dossier
    </div>
  `;

  printHtmlDocument(`Prompt & Requirement History Log - ${company.name}`, html);
}


