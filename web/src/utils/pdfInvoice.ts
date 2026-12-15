import { jsPDF } from 'jspdf';
import type { AdminPrivateSettings, InvoiceItem, PublicShopConfig } from '../types/crs';
import { formatCurrencyExact, formatTimestamp } from './formatters';
import { buildInvoiceShareMessage, openWhatsAppChat } from './whatsapp';

async function loadImageAsDataUrl(url: string): Promise<string | null> {
  if (!url) return null;
  if (url.startsWith('data:image/')) return url;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('failed'));
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export async function buildInvoicePdfDoc(
  invoice: InvoiceItem,
  shop: PublicShopConfig,
  adminSettings: AdminPrivateSettings
): Promise<jsPDF> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const margin = 16;
  const pageWidth = doc.internal.pageSize.getWidth();
  const rightEdge = pageWidth - margin;
  let y = 18;

  const logoData = await loadImageAsDataUrl(shop.logoUrl || '/crs-logo.png');
  let titleX = margin;
  if (logoData) {
    try {
      doc.addImage(logoData, 'PNG', margin, y - 5, 17, 17);
      titleX = margin + 19;
    } catch {
      titleX = margin;
    }
  }

  // Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(17, 17, 17);
  doc.text(shop.shopName || 'CRS Shopping Centre', titleX, y + 2);

  doc.setFontSize(11);
  doc.text(`INVOICE ${invoice.invoiceNumber}`, rightEdge, y + 2, { align: 'right' });

  y += 8;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(102, 102, 102);
  doc.text(shop.address || 'Gudalur, The Nilgiris, Tamil Nadu, India', titleX, y);
  doc.text(`Date: ${formatTimestamp(invoice.createdAt)}`, rightEdge, y, { align: 'right' });

  y += 5;
  doc.text(`Phone: ${shop.phone} • WhatsApp: +${shop.whatsappNumber}`, titleX, y);
  if (invoice.orderRef) {
    doc.text(`Order Ref: ${invoice.orderRef}`, rightEdge, y, { align: 'right' });
  }

  if (adminSettings.gstin || adminSettings.businessRegNumber) {
    y += 5;
    const regParts = [
      adminSettings.gstin ? `GSTIN: ${adminSettings.gstin}` : '',
      adminSettings.businessRegNumber ? `Reg: ${adminSettings.businessRegNumber}` : ''
    ].filter(Boolean);
    doc.text(regParts.join(' • '), titleX, y);
  }

  y += 6;
  doc.setDrawColor(229, 229, 229);
  doc.line(margin, y, rightEdge, y);

  // Bill To
  y += 8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(17, 17, 17);
  doc.text('BILL TO', margin, y);
  doc.text(`PAYMENT STATUS: ${invoice.paymentStatus.toUpperCase()}`, rightEdge, y, { align: 'right' });

  y += 5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(invoice.customerName, margin, y);

  y += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(102, 102, 102);
  if (invoice.customerPhone) {
    doc.text(`Mobile: ${invoice.customerPhone}`, margin, y);
    y += 5;
  }
  if (invoice.customerGstin) {
    doc.text(`Customer GSTIN: ${invoice.customerGstin}`, margin, y);
    y += 5;
  }

  y += 3;
  doc.setFillColor(247, 247, 247);
  doc.rect(margin, y, rightEdge - margin, 8, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(17, 17, 17);
  doc.text('ITEM / MODEL', margin + 2, y + 5.5);
  doc.text('QTY', rightEdge - 62, y + 5.5, { align: 'right' });
  doc.text('UNIT PRICE', rightEdge - 32, y + 5.5, { align: 'right' });
  doc.text('TOTAL', rightEdge - 2, y + 5.5, { align: 'right' });

  y += 12;
  const curr = shop.currencySymbol === '₹' ? 'INR ' : `${shop.currencySymbol} `;

  invoice.items.forEach((line) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(17, 17, 17);
    const title = [line.productName, [line.brand, line.model].filter(Boolean).join(' ')]
      .filter(Boolean)
      .join(' • ');
    doc.text(title.slice(0, 56), margin + 2, y);

    doc.setFont('helvetica', 'normal');
    doc.text(String(line.quantity), rightEdge - 62, y, { align: 'right' });
    doc.text(formatCurrencyExact(line.unitPrice, curr), rightEdge - 32, y, { align: 'right' });
    doc.text(formatCurrencyExact(line.lineTotal, curr), rightEdge - 2, y, { align: 'right' });

    y += 6.5;
    if (y > 250) {
      doc.addPage();
      y = 20;
    }
  });

  y += 2;
  doc.setDrawColor(229, 229, 229);
  doc.line(margin, y, rightEdge, y);
  y += 7;

  const drawSummaryRow = (label: string, val: string, bold = false) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(bold ? 11 : 9.5);
    doc.setTextColor(17, 17, 17);
    doc.text(label, rightEdge - 58, y);
    doc.text(val, rightEdge - 2, y, { align: 'right' });
    y += bold ? 7 : 5.5;
  };

  drawSummaryRow('Subtotal', formatCurrencyExact(invoice.subtotal, curr));
  if (invoice.gstEnabled && invoice.gstAmount > 0) {
    drawSummaryRow('Applicable GST', formatCurrencyExact(invoice.gstAmount, curr));
  }
  if (invoice.discount > 0) {
    drawSummaryRow('Discount', `-${formatCurrencyExact(invoice.discount, curr)}`);
  }
  drawSummaryRow('Grand Total', formatCurrencyExact(invoice.grandTotal, curr), true);
  drawSummaryRow('Amount Received', formatCurrencyExact(invoice.amountReceived, curr));
  drawSummaryRow('Balance Due', formatCurrencyExact(invoice.outstandingBalance, curr), true);

  y += 4;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(102, 102, 102);
  if (invoice.warrantyDetails) {
    doc.text(`Warranty: ${invoice.warrantyDetails}`, margin, y);
    y += 5;
  }
  if (invoice.paymentNotes) {
    doc.text(`Payment Notes: ${invoice.paymentNotes}`, margin, y);
    y += 5;
  }
  if (invoice.notes) {
    doc.text(`Notes: ${invoice.notes}`, margin, y);
    y += 5;
  }

  y += 6;
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(17, 17, 17);
  doc.text(shop.invoiceFooter || 'Thank you for shopping with CRS Shopping Centre, Gudalur.', margin, y);

  return doc;
}

export async function downloadInvoicePdf(
  invoice: InvoiceItem,
  shop: PublicShopConfig,
  adminSettings: AdminPrivateSettings
): Promise<void> {
  const doc = await buildInvoicePdfDoc(invoice, shop, adminSettings);
  doc.save(`${invoice.invoiceNumber}.pdf`);
}

export async function shareInvoiceThroughWhatsApp(
  invoice: InvoiceItem,
  shop: PublicShopConfig,
  adminSettings: AdminPrivateSettings
): Promise<'shared_file' | 'downloaded_and_whatsapp'> {
  const doc = await buildInvoicePdfDoc(invoice, shop, adminSettings);
  const blob = doc.output('blob');
  const file = new File([blob], `${invoice.invoiceNumber}.pdf`, { type: 'application/pdf' });
  const summaryText = buildInvoiceShareMessage(shop, invoice);

  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    navigator.canShare?.({ files: [file] })
  ) {
    try {
      await navigator.share({
        title: `${shop.shopName} Invoice ${invoice.invoiceNumber}`,
        text: summaryText,
        files: [file]
      });
      return 'shared_file';
    } catch {
      // Fall through to download + WhatsApp
    }
  }

  doc.save(`${invoice.invoiceNumber}.pdf`);
  const targetPhone = invoice.customerPhone || shop.whatsappNumber;
  openWhatsAppChat(targetPhone, summaryText);
  return 'downloaded_and_whatsapp';
}
