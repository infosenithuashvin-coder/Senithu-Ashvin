import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { GalleryPhoto, SuiteFormatMode, SuiteItinerary } from '../types';
import { resolveGalleryPhoto } from '../data/presetGallery';

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function escapeCsvCell(val: unknown): string {
  const str = String(val ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportItineraryJSON(itinerary: SuiteItinerary): void {
  const blob = new Blob([JSON.stringify(itinerary, null, 2)], { type: 'application/json' });
  const safeRef = (itinerary.referenceCode || 'itinerary').replace(/[^a-zA-Z0-9_-]/g, '_');
  triggerDownload(blob, `${safeRef}_hansana_itinerary.json`);
}

export function exportItineraryCSV(itinerary: SuiteItinerary): void {
  const headers = [
    'Day',
    'Date',
    'Destination',
    'Title',
    'Morning',
    'Afternoon',
    'Evening',
    'Accommodation',
    'Meals',
    'Transport',
    `Estimated Cost (${itinerary.currency})`,
  ];

  const rows = itinerary.days.map((d) => [
    d.dayNumber,
    d.date,
    d.destination,
    d.title,
    d.morning,
    d.afternoon,
    d.evening,
    d.accommodation,
    d.meals,
    d.transport,
    Number(d.estimatedCost || 0).toFixed(2),
  ]);

  const csvLines = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
  const blob = new Blob(['\uFEFF' + csvLines], { type: 'text/csv;charset=utf-8;' });
  const safeRef = (itinerary.referenceCode || 'itinerary').replace(/[^a-zA-Z0-9_-]/g, '_');
  triggerDownload(blob, `${safeRef}_circuit_summary.csv`);
}

async function imageUrlToDataUrl(url: string): Promise<string | null> {
  try {
    if (url.startsWith('data:image/')) return url;
    const res = await fetch(url);
    const blob = await res.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export async function exportItineraryPDF(
  itinerary: SuiteItinerary,
  format: SuiteFormatMode,
  customPhotos: GalleryPhoto[]
): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const safeRef = (itinerary.referenceCode || 'itinerary').replace(/[^a-zA-Z0-9_-]/g, '_');

  // Header band
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 32, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('HANSANA TOURS AND TRAVELS PVT LTD', 14, 13);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(167, 243, 208);
  const subtitle =
    format === 'dossier'
      ? 'EXECUTIVE CIRCUIT DOSSIER'
      : format === 'summary'
      ? 'OPERATIONAL CIRCUIT SUMMARY MATRIX'
      : 'COMMERCIAL TAX INVOICE';
  doc.text(`${subtitle}  |  REF: ${itinerary.referenceCode}`, 14, 20);
  doc.setTextColor(203, 213, 225);
  doc.text(`Client: ${itinerary.clientName} (${itinerary.pax} Pax)  |  ${itinerary.startDate} to ${itinerary.endDate}`, 14, 26);

  doc.setTextColor(15, 23, 42);

  if (format === 'invoice') {
    const lineItems =
      itinerary.invoiceLineItems && itinerary.invoiceLineItems.length > 0
        ? itinerary.invoiceLineItems
        : itinerary.days.map((d) => ({
            description: `Day ${d.dayNumber}: ${d.destination} — ${d.accommodation || d.title}`,
            quantity: 1,
            unitPrice: Number(d.estimatedCost || 0),
          }));

    const subtotal = lineItems.reduce((sum, li) => sum + Number(li.quantity || 1) * Number(li.unitPrice || 0), 0);
    const taxAmount = subtotal * ((Number(itinerary.taxRate) || 0) / 100);
    const grandTotal = subtotal + taxAmount;

    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text(itinerary.title, 14, 42);

    autoTable(doc, {
      startY: 48,
      head: [['Description', 'Qty', `Unit Price (${itinerary.currency})`, `Line Total (${itinerary.currency})`]],
      body: lineItems.map((li) => [
        li.description,
        String(li.quantity),
        Number(li.unitPrice).toFixed(2),
        (Number(li.quantity) * Number(li.unitPrice)).toFixed(2),
      ]),
      styles: { fontSize: 9, cellPadding: 3 },
      headStyles: { fillColor: [5, 150, 105] },
      columnStyles: {
        1: { halign: 'right' },
        2: { halign: 'right' },
        3: { halign: 'right' },
      },
    });

    const finalY = ((doc as any).lastAutoTable?.finalY || 120) + 8;
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`Subtotal: ${itinerary.currency} ${subtotal.toFixed(2)}`, 196, finalY, { align: 'right' });
    doc.text(`VAT / TDL (${itinerary.taxRate}%): ${itinerary.currency} ${taxAmount.toFixed(2)}`, 196, finalY + 6, { align: 'right' });
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(`Grand Total: ${itinerary.currency} ${grandTotal.toFixed(2)}`, 196, finalY + 14, { align: 'right' });

    if (itinerary.invoiceNotes) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(71, 85, 105);
      const splitNotes = doc.splitTextToSize(itinerary.invoiceNotes, 180);
      doc.text(splitNotes, 14, finalY + 26);
    }

    doc.save(`${safeRef}_tax_invoice.pdf`);
    return;
  }

  if (format === 'summary') {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(itinerary.title, 14, 42);

    autoTable(doc, {
      startY: 48,
      head: [['Day', 'Date', 'Destination', 'Accommodation', 'Meals', 'Transport', `Rate (${itinerary.currency})`]],
      body: itinerary.days.map((d) => [
        `D${d.dayNumber}`,
        d.date || '-',
        d.destination,
        d.accommodation || '-',
        d.meals || '-',
        d.transport || '-',
        Number(d.estimatedCost || 0).toFixed(2),
      ]),
      styles: { fontSize: 8, cellPadding: 2.5 },
      headStyles: { fillColor: [15, 23, 42] },
      columnStyles: { 6: { halign: 'right' } },
    });

    doc.save(`${safeRef}_summary_table.pdf`);
    return;
  }

  // Executive Circuit Dossier
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(itinerary.title, 14, 42);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  const overviewLines = doc.splitTextToSize(itinerary.overview || '', 182);
  doc.text(overviewLines, 14, 49);

  let y = 52 + overviewLines.length * 4.5;

  for (const day of itinerary.days) {
    if (y > 235) {
      doc.addPage();
      y = 18;
    }

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(14, y, 182, 42, 2, 2, 'FD');

    const photo = resolveGalleryPhoto(day.photoId, customPhotos);
    let textX = 18;
    if (photo?.imageUrl) {
      const dataUrl = await imageUrlToDataUrl(photo.imageUrl);
      if (dataUrl) {
        try {
          const imgFormat = dataUrl.startsWith('data:image/png')
            ? 'PNG'
            : dataUrl.startsWith('data:image/webp')
            ? 'WEBP'
            : 'JPEG';
          doc.addImage(dataUrl, imgFormat, 17, y + 3, 46, 35);
          textX = 67;
        } catch {
          // Ignore image rendering fallback in PDF
        }
      }
    }

    doc.setTextColor(5, 150, 105);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text(`DAY ${day.dayNumber} · ${day.destination.toUpperCase()} · ${day.date || ''}`, textX, y + 8);

    doc.setTextColor(15, 23, 42);
    doc.setFontSize(10.5);
    doc.text(day.title, textX, y + 14);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(51, 65, 85);
    const bodyText = `AM: ${day.morning} | PM: ${day.afternoon} | Stay: ${day.accommodation} (${day.meals})`;
    const wrapped = doc.splitTextToSize(bodyText, 182 - (textX - 14) - 4);
    doc.text(wrapped.slice(0, 4), textX, y + 20);

    y += 47;
  }

  doc.save(`${safeRef}_executive_dossier.pdf`);
}
