import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type {
  CafeBill,
  CafePayment,
  CafePurchaseOrder,
  CafeSettingsConfig,
  CafeSupplier,
} from '../types';

/**
 * Format any raw phone number into clean WhatsApp international format.
 * (e.g. 9822114455 -> 919822114455)
 */
export function formatWhatsAppPhone(rawPhone?: string): string {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`;
  return digits.length >= 10 ? digits : '';
}

export interface SharePdfOptions {
  filename: string;
  doc?: jsPDF;
  blob?: Blob;
  title: string;
  text?: string;
  phone?: string;
  forceNativeShare?: boolean;
}

export interface SharePdfResult {
  success: boolean;
  method: 'web-share' | 'download-and-whatsapp' | 'download' | 'cancelled';
  error?: string;
}

/**
 * Trigger download of any PDF Blob in the browser
 */
export function downloadPdfBlob(blob: Blob, filename: string): void {
  const cleanFilename = filename.toLowerCase().endsWith('.pdf') ? filename : `${filename}.pdf`;
  const objectUrl = URL.createObjectURL(blob);
  const downloadAnchor = document.createElement('a');
  downloadAnchor.href = objectUrl;
  downloadAnchor.download = cleanFilename;
  downloadAnchor.style.display = 'none';
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();

  setTimeout(() => {
    document.body.removeChild(downloadAnchor);
    URL.revokeObjectURL(objectUrl);
  }, 3000);
}

/**
 * Get direct WhatsApp link for desktop (WhatsApp Desktop / Web) or mobile (WhatsApp App)
 */
export function getWhatsAppDirectUrl(phone: string, text: string): string {
  const cleanPhone = formatWhatsAppPhone(phone);
  if (!cleanPhone) return '';
  const encodedText = encodeURIComponent(text);
  // Universal WhatsApp API URL that triggers WhatsApp desktop app on Windows or mobile app or web
  return `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodedText}`;
}

/**
 * Directly open WhatsApp chat to specific phone number without intermediate redirects
 */
export function openSupplierWhatsAppChat(phone: string, text: string): boolean {
  const url = getWhatsAppDirectUrl(phone, text);
  if (!url) return false;
  try {
    const win = window.open(url, '_blank', 'noopener,noreferrer');
    if (!win) {
      window.location.href = url;
    }
    return true;
  } catch {
    window.location.href = url;
    return true;
  }
}

/**
 * Open PDF in a new tab for previewing or printing
 */
export function previewOrPrintPdf(doc: jsPDF): void {
  const blob = doc.output('blob');
  const objectUrl = URL.createObjectURL(blob);
  window.open(objectUrl, '_blank');
  setTimeout(() => {
    URL.revokeObjectURL(objectUrl);
  }, 60000);
}

/**
 * Build rich structured WhatsApp message for a purchase order
 */
export function createPurchaseOrderShareText(
  order: CafePurchaseOrder,
  supplier?: CafeSupplier,
  settings?: CafeSettingsConfig | null,
): string {
  const supplierName = supplier?.name || order.supplier || 'Supplier';
  const cafeName = settings?.restaurantName || 'AJALKAR CAFE & BISTRO';
  const total = Number(order.totalAmount || 0).toFixed(2);
  const poNum = order.poNumber || `PO-${order.id}`;
  const validItems = Array.isArray(order.items) ? order.items.filter((i) => i.name && i.name.trim()) : [];
  const itemCount = validItems.length;

  return [
    `*Purchase Order: ${poNum}*`,
    `*${cafeName}*`,
    `Hello ${supplierName},`,
    `💰 Total: ₹${total} (${itemCount} item${itemCount === 1 ? '' : 's'})`,
    order.expectedDelivery ? `🚚 Expected Delivery: ${order.expectedDelivery.slice(0, 10)}` : '',
    '',
    `📎 Attached is official Purchase Order PDF. Kindly confirm and dispatch. Thank you!`,
  ]
    .filter(Boolean)
    .join('\n');
}

/**
 * Universal PDF Sharing Engine:
 * 1. If explicit native share is requested and supported, invokes navigator.share.
 * 2. Otherwise (standard WhatsApp supplier workflow):
 *    - Automatically downloads the .pdf file to user's computer/phone
 *    - Directly opens the selected supplier's WhatsApp chat with formatted order details!
 */
export async function sharePdfFile(options: SharePdfOptions): Promise<SharePdfResult> {
  const { filename, title, text, phone, forceNativeShare } = options;

  let blob = options.blob;
  if (!blob && options.doc) {
    blob = options.doc.output('blob');
  }

  if (!blob) {
    throw new Error('No PDF document or blob provided to sharePdfFile');
  }

  // Ensure file has .pdf extension
  const cleanFilename = filename.toLowerCase().endsWith('.pdf') ? filename : `${filename}.pdf`;
  const cleanPhone = formatWhatsAppPhone(phone);

  // 1. If explicit native share requested and supported (e.g. mobile share sheet)
  if (forceNativeShare && typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    const pdfFile = new File([blob], cleanFilename, { type: 'application/pdf' });
    try {
      if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [pdfFile] })) {
        await navigator.share({
          title,
          text: text || title,
          files: [pdfFile],
        });
        return { success: true, method: 'web-share' };
      }
    } catch (shareErr: any) {
      if (shareErr?.name === 'AbortError') {
        return { success: false, method: 'cancelled' };
      }
      console.warn('Native share with files failed, continuing to download + WhatsApp:', shareErr);
    }
  }

  // 2. Download the PDF file to user device
  downloadPdfBlob(blob, cleanFilename);

  // 3. Directly open WhatsApp chat to supplier's phone if available
  if (cleanPhone) {
    const messageLines = [
      `*${title}*`,
      '',
      `📄 The official PDF document "*${cleanFilename}*" has been downloaded.`,
      `Please attach the PDF file here to send.`,
      '',
      text ? `${text}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    openSupplierWhatsAppChat(cleanPhone, messageLines);
    return { success: true, method: 'download-and-whatsapp' };
  }

  return { success: true, method: 'download' };
}

/**
 * Generate a high quality Purchase Order / Receipt PDF
 */
export function generatePurchaseReceiptPdf(
  order: CafePurchaseOrder,
  supplier?: CafeSupplier,
  settings?: CafeSettingsConfig | null,
): jsPDF {
  const doc = new jsPDF();
  const brandName = settings?.restaurantName || 'AJALKAR CAFE & BISTRO';
  const brandLocation = [settings?.address || 'Pune, Maharashtra', settings?.phone || '9822114455']
    .filter(Boolean)
    .join(' · ');

  // Brand Header
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(193, 133, 83); // #C18553
  doc.text(brandName.toUpperCase(), 14, 18);

  // Brand Location / Contact
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(123, 98, 82);
  doc.text(brandLocation, 14, 24);

  // Document Title
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(51, 34, 24);
  doc.text('PURCHASE ORDER & RECEIPT', 14, 34);

  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(`Supplier: ${order.supplier || supplier?.name || '—'}`, 14, 40);

  // Brand Accent Line
  doc.setDrawColor(193, 133, 83);
  doc.setLineWidth(0.8);
  doc.line(14, 43, 196, 43);

  // Info Card Table
  autoTable(doc, {
    startY: 46,
    theme: 'plain',
    styles: {
      fontSize: 8.5,
      cellPadding: 3,
      fillColor: [250, 240, 228],
      lineColor: [238, 223, 207],
      lineWidth: 0.5,
      textColor: [51, 34, 24],
    },
    head: [
      [
        { content: 'PO / Bill No.', styles: { fontStyle: 'bold', textColor: [123, 98, 82], fontSize: 7.5 } },
        { content: 'Order Date', styles: { fontStyle: 'bold', textColor: [123, 98, 82], fontSize: 7.5 } },
        { content: 'Expected Delivery', styles: { fontStyle: 'bold', textColor: [123, 98, 82], fontSize: 7.5 } },
        { content: 'Status', styles: { fontStyle: 'bold', textColor: [123, 98, 82], fontSize: 7.5 } },
      ],
    ],
    body: [
      [
        { content: order.poNumber || '—', styles: { fontStyle: 'bold', fontSize: 9.5 } },
        { content: order.orderDate ? order.orderDate.slice(0, 10) : new Date().toISOString().slice(0, 10), styles: { fontStyle: 'bold', fontSize: 9.5 } },
        { content: order.expectedDelivery ? order.expectedDelivery.slice(0, 10) : '—', styles: { fontStyle: 'bold', fontSize: 9.5 } },
        { content: String(order.status || 'Pending').toUpperCase(), styles: { fontStyle: 'bold', fontSize: 9.5 } },
      ],
    ],
    margin: { left: 14, right: 14 },
  });

  const items = Array.isArray(order.items) ? order.items : [];
  const startY = (doc as any).lastAutoTable ? (doc as any).lastAutoTable.finalY + 8 : 70;

  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(51, 34, 24);
  doc.text('Items Ordered', 14, startY);

  autoTable(doc, {
    startY: startY + 3,
    head: [['Sr.', 'Item Description', 'Qty', 'Rate (Rs)', 'Tax %', 'Amount (Rs)']],
    body: items.map((item, index) => {
      const qty = Number(item.qty || 0);
      const rate = Number(item.rate || 0);
      const discount = Number(item.discount || 0);
      const tax = Number(item.tax || 0);
      const subtotal = qty * rate;
      const discounted = subtotal - (subtotal * discount / 100);
      const computedAmount = discounted + (discounted * tax / 100);
      const finalAmt = Number(item.amount || computedAmount).toFixed(2);

      return [
        index + 1,
        item.name,
        `${item.qty} ${item.unit || ''}`.trim(),
        rate.toFixed(2),
        tax > 0 ? `${tax}%` : '0%',
        finalAmt,
      ];
    }),
    theme: 'grid',
    headStyles: {
      fillColor: [140, 91, 61], // #8C5B3D
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 9,
    },
    bodyStyles: {
      fontSize: 8.5,
      textColor: [51, 34, 24],
    },
    alternateRowStyles: {
      fillColor: [253, 248, 243],
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 14 },
      1: { cellWidth: 'auto' },
      2: { halign: 'center', cellWidth: 26 },
      3: { halign: 'right', cellWidth: 26 },
      4: { halign: 'center', cellWidth: 20 },
      5: { halign: 'right', cellWidth: 28 },
    },
    margin: { left: 14, right: 14 },
  });

  const finalY = (doc as any).lastAutoTable ? (doc as any).lastAutoTable.finalY + 8 : 120;

  // Grand Total Box
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(51, 34, 24);
  const totalVal = Number(order.totalAmount || 0).toFixed(2);
  doc.text(`Total Amount: Rs ${totalVal}`, 196, finalY, { align: 'right' });

  // Notes & terms
  if (order.notes) {
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text(`Notes: ${order.notes}`, 14, finalY + 8);
  }

  // Footer notes
  doc.setFontSize(8);
  doc.setFont('helvetica', 'italic');
  doc.setTextColor(158, 133, 117);
  doc.text('Computer-generated Purchase Document from Ajalkar Cafe POS System.', 14, finalY + (order.notes ? 16 : 10));

  return doc;
}

/**
 * Generate a high quality Official Tax Invoice & Payment Receipt PDF
 */
export function generateOfficialReceiptPdf(
  bill: CafeBill,
  payment?: CafePayment | null,
  settings?: CafeSettingsConfig | null,
): jsPDF {
  const doc = new jsPDF({
    unit: 'mm',
    format: 'a4',
  });

  const brandName = settings?.restaurantName || 'AJALKAR CAFE & BISTRO';
  const brandTagline = settings?.tradeName || 'Artisan Coffee & Culinary Experience';
  const brandAddress = settings?.address || 'Shop 4, Phoenix Marketcity, Pune';
  const brandPhone = settings?.phone || '+91 98221 14455';
  const gstin = settings?.gstNumber ? `GSTIN: ${settings.gstNumber}` : '';
  const fssai = (settings as any)?.fssaiNumber ? `FSSAI: ${(settings as any).fssaiNumber}` : '';

  // Header Title & Cafe Branding
  doc.setFontSize(15);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(193, 133, 83); // #C18553
  doc.text(brandName.toUpperCase(), 14, 18);

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(123, 98, 82);
  doc.text(brandTagline, 14, 23);

  const contactLine = [brandAddress, brandPhone].filter(Boolean).join(' | ');
  doc.text(contactLine, 14, 28);

  const taxIdLine = [gstin, fssai].filter(Boolean).join('  •  ');
  if (taxIdLine) {
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(taxIdLine, 14, 33);
  }

  // Right Side - INVOICE / RECEIPT
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(51, 34, 24);
  doc.text('TAX INVOICE & RECEIPT', 196, 18, { align: 'right' });

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(`Invoice No: ${bill.billNumber || '—'}`, 196, 24, { align: 'right' });
  doc.text(`Date: ${new Date(bill.createdAt || Date.now()).toLocaleString()}`, 196, 29, { align: 'right' });
  if (bill.tableNumber) {
    doc.text(`Table: ${bill.tableNumber} (${bill.orderType || 'DINE_IN'})`, 196, 34, { align: 'right' });
  }

  // Brand Separator Line
  doc.setDrawColor(193, 133, 83);
  doc.setLineWidth(0.8);
  doc.line(14, 38, 196, 38);

  // Customer & Bill Info Box
  autoTable(doc, {
    startY: 41,
    theme: 'plain',
    styles: {
      fontSize: 8.5,
      cellPadding: 3,
      fillColor: [250, 240, 228],
      lineColor: [238, 223, 207],
      lineWidth: 0.5,
      textColor: [51, 34, 24],
    },
    head: [
      [
        { content: 'Billed To (Customer)', styles: { fontStyle: 'bold', textColor: [123, 98, 82], fontSize: 7.5 } },
        { content: 'Contact', styles: { fontStyle: 'bold', textColor: [123, 98, 82], fontSize: 7.5 } },
        { content: 'Order Type', styles: { fontStyle: 'bold', textColor: [123, 98, 82], fontSize: 7.5 } },
        { content: 'Payment Status', styles: { fontStyle: 'bold', textColor: [123, 98, 82], fontSize: 7.5 } },
      ],
    ],
    body: [
      [
        { content: bill.customerName || 'Walk-in Guest', styles: { fontStyle: 'bold', fontSize: 9 } },
        { content: bill.customerPhone || '—', styles: { fontSize: 8.5 } },
        { content: String(bill.orderType || 'DINE_IN').replace('_', ' '), styles: { fontSize: 8.5 } },
        { content: 'PAID (SUCCESS)', styles: { fontStyle: 'bold', textColor: [5, 150, 105], fontSize: 9 } },
      ],
    ],
    margin: { left: 14, right: 14 },
  });

  // Items Table
  const items = Array.isArray(bill.items) ? bill.items : [];
  const startItemsY = (doc as any).lastAutoTable ? (doc as any).lastAutoTable.finalY + 6 : 65;

  autoTable(doc, {
    startY: startItemsY,
    head: [['Sr.', 'Item Description', 'Qty', 'Price (Rs)', 'Total (Rs)']],
    body: items.map((item, idx) => {
      const itemName = item.itemName || (item as any).name || 'Item';
      const qty = item.quantity || (item as any).qty || 1;
      const price = Number(item.unitPrice || (item as any).rate || (item as any).price || 0);
      const total = Number(item.totalPrice || (item as any).amount || (qty * price));
      return [
        idx + 1,
        itemName,
        qty,
        price.toFixed(2),
        total.toFixed(2),
      ];
    }),
    theme: 'grid',
    headStyles: {
      fillColor: [140, 91, 61], // #8C5B3D
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.5,
    },
    bodyStyles: {
      fontSize: 8.5,
      textColor: [51, 34, 24],
    },
    alternateRowStyles: {
      fillColor: [253, 248, 243],
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 12 },
      1: { cellWidth: 'auto' },
      2: { halign: 'center', cellWidth: 20 },
      3: { halign: 'right', cellWidth: 28 },
      4: { halign: 'right', cellWidth: 32 },
    },
    margin: { left: 14, right: 14 },
  });

  const finalItemsY = (doc as any).lastAutoTable ? (doc as any).lastAutoTable.finalY + 6 : 120;

  // Totals breakdown on the right
  const summaryX = 120;
  const valX = 196;
  let curY = finalItemsY;

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);

  // Subtotal
  doc.text('Subtotal:', summaryX, curY);
  doc.text(`Rs ${Number(bill.subtotal || 0).toFixed(2)}`, valX, curY, { align: 'right' });
  curY += 5;

  // Discount
  if (bill.discountAmount && bill.discountAmount > 0) {
    doc.setTextColor(5, 150, 105);
    doc.text(`Discount (${bill.discountReason || 'Special'}):`, summaryX, curY);
    doc.text(`-Rs ${Number(bill.discountAmount).toFixed(2)}`, valX, curY, { align: 'right' });
    curY += 5;
    doc.setTextColor(71, 85, 105);
  }

  // CGST & SGST
  if (bill.gstAmount && bill.gstAmount > 0) {
    const halfGst = (bill.gstAmount / 2).toFixed(2);
    const halfRate = (bill.gstRate ? bill.gstRate / 2 : 2.5);
    doc.text(`CGST (${halfRate}%):`, summaryX, curY);
    doc.text(`Rs ${halfGst}`, valX, curY, { align: 'right' });
    curY += 5;

    doc.text(`SGST (${halfRate}%):`, summaryX, curY);
    doc.text(`Rs ${halfGst}`, valX, curY, { align: 'right' });
    curY += 5;
  }

  // Service charge
  if (bill.serviceChargeAmount && bill.serviceChargeAmount > 0) {
    doc.text(`Service Charge (${bill.serviceChargeRate || 5}%):`, summaryX, curY);
    doc.text(`Rs ${Number(bill.serviceChargeAmount).toFixed(2)}`, valX, curY, { align: 'right' });
    curY += 5;
  }

  // Round off
  if (bill.roundOff && bill.roundOff !== 0) {
    doc.text('Round Off:', summaryX, curY);
    const sign = bill.roundOff > 0 ? '+' : '';
    doc.text(`${sign}Rs ${Number(bill.roundOff).toFixed(2)}`, valX, curY, { align: 'right' });
    curY += 5;
  }

  // Grand Total line
  doc.setDrawColor(193, 133, 83);
  doc.setLineWidth(0.5);
  doc.line(summaryX, curY - 1, valX, curY - 1);

  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(51, 34, 24);
  doc.text('GRAND TOTAL PAID:', summaryX, curY + 4);
  doc.text(`Rs ${Number(bill.grandTotal || 0).toFixed(2)}`, valX, curY + 4, { align: 'right' });
  curY += 12;

  // Payment Details Section
  const paymentMethod = payment?.paymentMethod || bill.paymentMethod || 'CASH';
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(51, 34, 24);
  doc.text('Payment Information:', 14, curY);

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  const paymentDetails = [
    `Method: ${paymentMethod}`,
    `Status: SUCCESS`,
    payment?.transactionRef ? `Txn Ref: ${payment.transactionRef}` : null,
    payment?.paymentId ? `Payment ID: ${payment.paymentId}` : null,
  ].filter(Boolean).join('   |   ');
  doc.text(paymentDetails, 14, curY + 5);

  // Footer message
  const footerY = Math.max(curY + 16, 270);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'italic');
  doc.setTextColor(158, 133, 117);
  const footerText = settings?.receiptFooter || 'Thank you for dining with us! Please visit again.';
  doc.text(`"${footerText}"`, 105, footerY, { align: 'center' });

  return doc;
}

/**
 * Download Purchase Order Receipt PDF directly
 */
export function downloadPurchaseReceiptPdf(
  order: CafePurchaseOrder,
  supplier?: CafeSupplier,
  settings?: CafeSettingsConfig | null,
): void {
  const doc = generatePurchaseReceiptPdf(order, supplier, settings);
  const filename = `Purchase-Order-${order.poNumber || 'order'}.pdf`;
  const blob = doc.output('blob');
  downloadPdfBlob(blob, filename);
}

/**
 * Direct file sharing via Web Share: Attaches the actual PDF file directly into WhatsApp
 */
export async function sharePurchaseOrderFileToWhatsApp(
  order: CafePurchaseOrder,
  supplierPhone?: string,
  supplier?: CafeSupplier,
  settings?: CafeSettingsConfig | null,
): Promise<{ success: boolean; method: string; error?: string }> {
  const doc = generatePurchaseReceiptPdf(order, supplier, settings);
  const filename = `Purchase-Order-${order.poNumber || 'order'}.pdf`;
  const blob = doc.output('blob');
  const pdfFile = new File([blob], filename, { type: 'application/pdf' });
  const messageText = createPurchaseOrderShareText(order, supplier, settings);
  const phoneToUse = supplierPhone || supplier?.phone || (order as any).supplierPhone || '';
  const cleanPhone = formatWhatsAppPhone(phoneToUse);

  // 1. Try Native Web Share with ACTUAL PDF File attached (Attaches the real PDF directly into WhatsApp)
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [pdfFile] })) {
        await navigator.share({
          title: `Purchase Order ${order.poNumber}`,
          text: messageText,
          files: [pdfFile],
        });
        return { success: true, method: 'native-share-pdf' };
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        return { success: false, method: 'cancelled' };
      }
      console.warn('Native share with PDF file failed, continuing to direct WhatsApp chat:', err);
    }
  }

  // 2. Fallback: if browser cannot attach file, open WhatsApp chat and download PDF
  if (cleanPhone) {
    const opened = openSupplierWhatsAppChat(cleanPhone, messageText);
    setTimeout(() => {
      downloadPdfBlob(blob, filename);
    }, 250);
    return { success: opened, method: 'whatsapp-chat-and-pdf' };
  }

  downloadPdfBlob(blob, filename);
  return { success: true, method: 'download-pdf' };
}

/**
 * Direct shortcut: download PDF and open WhatsApp in the selected supplier's chat
 */
export function sendPurchaseOrderViaWhatsApp(
  order: CafePurchaseOrder,
  supplierPhone?: string,
  supplier?: CafeSupplier,
  settings?: CafeSettingsConfig | null,
): { success: boolean; error?: string } {
  const phoneToUse = supplierPhone || supplier?.phone || (order as any).supplierPhone || '';
  const cleanPhone = formatWhatsAppPhone(phoneToUse);
  if (!cleanPhone) {
    return { success: false, error: 'Please enter a valid WhatsApp phone number.' };
  }

  // 1. Open supplier WhatsApp chat directly FIRST (synchronous to preserve user gesture)
  const messageText = createPurchaseOrderShareText(order, supplier, settings);
  const opened = openSupplierWhatsAppChat(cleanPhone, messageText);

  // 2. Download official PDF in subsequent tick so it doesn't block the WhatsApp window
  setTimeout(() => {
    downloadPurchaseReceiptPdf(order, supplier, settings);
  }, 250);

  return { success: opened };
}

/**
 * Smart sharing:
 * 1. If device supports native file sharing (Mobile, Tablet, supported PC), attaches the ACTUAL .PDF file directly into WhatsApp!
 * 2. If not supported, directly opens WhatsApp to the supplier's number and downloads the PDF receipt.
 */
export async function shareOrSendPurchaseOrder(
  order: CafePurchaseOrder,
  supplierPhone?: string,
  supplier?: CafeSupplier,
  settings?: CafeSettingsConfig | null,
): Promise<{ success: boolean; method: string; error?: string }> {
  const phoneToUse = supplierPhone || supplier?.phone || (order as any).supplierPhone || '';
  const cleanPhone = formatWhatsAppPhone(phoneToUse);

  const doc = generatePurchaseReceiptPdf(order, supplier, settings);
  const filename = `Purchase-Order-${order.poNumber || 'order'}.pdf`;
  const blob = doc.output('blob');
  const pdfFile = new File([blob], filename, { type: 'application/pdf' });
  const messageText = createPurchaseOrderShareText(order, supplier, settings);

  // If a valid supplier phone number is provided, ALWAYS address directly to that supplier's WhatsApp!
  // Web Share API (navigator.share) does not support recipient phone numbers and drops the contact.
  if (cleanPhone) {
    const res = sendPurchaseOrderViaWhatsApp(order, cleanPhone, supplier, settings);
    return { success: res.success, method: 'whatsapp-chat-and-pdf', error: res.error };
  }

  // 1. Try Native Web Share only when NO specific phone number was provided
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [pdfFile] })) {
        await navigator.share({
          title: `Purchase Order ${order.poNumber}`,
          text: messageText,
          files: [pdfFile],
        });
        return { success: true, method: 'native-share-pdf' };
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        return { success: false, method: 'cancelled' };
      }
      console.warn('Native share with PDF failed, continuing with direct download:', err);
    }
  }

  // 2. Fallback: download PDF
  downloadPdfBlob(blob, filename);
  return { success: true, method: 'download-pdf' };
}

/**
 * High-level shortcut to generate and share Purchase Order PDF directly to supplier
 */
export async function sharePurchaseOrderPdf(
  order: CafePurchaseOrder,
  supplier?: CafeSupplier,
  settings?: CafeSettingsConfig | null,
  options?: { forceNativeShare?: boolean; customPhone?: string },
): Promise<SharePdfResult> {
  const doc = generatePurchaseReceiptPdf(order, supplier, settings);
  const filename = `Purchase-Order-${order.poNumber || 'order'}.pdf`;
  const summary = createPurchaseOrderShareText(order, supplier, settings);
  const effectivePhone = options?.customPhone || supplier?.phone || (order as any).supplierPhone || '';

  return sharePdfFile({
    filename,
    doc,
    title: `Purchase Order ${order.poNumber} - ${settings?.restaurantName || 'AJALKAR CAFE'}`,
    text: summary,
    phone: effectivePhone,
    forceNativeShare: options?.forceNativeShare,
  });
}

/**
 * High-level shortcut to generate and share Bill / Payment Receipt PDF
 */
export async function shareBillReceiptPdf(
  bill: CafeBill,
  payment?: CafePayment | null,
  settings?: CafeSettingsConfig | null,
): Promise<SharePdfResult> {
  const doc = generateOfficialReceiptPdf(bill, payment, settings);
  const filename = `Receipt-${bill.billNumber || 'invoice'}.pdf`;
  const brandName = settings?.restaurantName || 'AJALKAR CAFE & BISTRO';
  const grandTotal = Number(bill.grandTotal || 0).toFixed(2);

  const summary = [
    `Receipt No: ${bill.billNumber}`,
    `Customer: ${bill.customerName || 'Guest'}`,
    `Table: ${bill.tableNumber || 'Takeaway'}`,
    `Amount Paid: Rs ${grandTotal}`,
    `Status: PAID (SUCCESS)`,
  ].join('\n');

  return sharePdfFile({
    filename,
    doc,
    title: `Tax Invoice & Receipt ${bill.billNumber} - ${brandName}`,
    text: summary,
    phone: bill.customerPhone || '',
  });
}
