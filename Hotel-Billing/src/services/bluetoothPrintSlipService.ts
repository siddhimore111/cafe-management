import { CafeKOT, CafeBill, CafePayment, CafeSettingsConfig } from '../types';
import { bluetoothPrinterService, EscPosBuilder } from './bluetoothPrinterService';

/**
 * Word wrap helper that breaks strings cleanly at word boundaries (whitespace),
 * preventing awkward mid-word breaks on narrow thermal paper (e.g. 58mm).
 */
function wrapWords(text: string, maxLen: number): string[] {
  if (!text) return [];
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let currentLine = '';

  for (const word of words) {
    if (!currentLine) {
      currentLine = word;
    } else if ((currentLine + ' ' + word).length <= maxLen) {
      currentLine += ' ' + word;
    } else {
      lines.push(currentLine);
      currentLine = word;
    }
  }
  if (currentLine) {
    lines.push(currentLine);
  }
  return lines;
}

/**
 * Format and print a Kitchen Order Ticket (KOT) directly via Web Bluetooth to the thermal printer
 * Optimized for high-contrast thermal readability in the kitchen
 */
export async function printKotViaBluetooth(
  kot: CafeKOT,
  settings?: CafeSettingsConfig | null
): Promise<string> {
  const paperWidth = (settings?.paperWidth as any) || '80mm';
  const is58 = paperWidth === '58mm';
  const maxChars = is58 ? 32 : 48;
  const copies = settings?.kotCopies ? parseInt(settings.kotCopies.replace(/\D/g, '')) || 1 : 1;
  const builder = new EscPosBuilder(paperWidth);

  for (let c = 0; c < copies; c++) {
    builder.init();

    // 1. Cafe / Brand Header
    builder.alignCenter();
    builder.bold(true).doubleSize(true);
    const brandName = (settings?.restaurantName || (settings as any)?.cafeName || 'AJALKAR HOTEL & RESTAURANT').toUpperCase();
    builder.textLine(brandName);
    builder.doubleSize(false).bold(false);

    builder.divider('=');
    builder.bold(true);
    builder.textLine('KITCHEN ORDER TICKET (KOT)');
    builder.bold(false);
    builder.divider('=');

    // 2. High-Visibility Table & Ticket Banner
    builder.alignLeft();
    builder.bold(true);
    const tableText = kot.tableNumber ? `TABLE: TABLE ${kot.tableNumber}` : `TYPE: ${kot.orderType || 'TAKEAWAY'}`;
    const kotText = kot.kotNumber ? `KOT: ${kot.kotNumber}` : `KOT #${kot.id}`;
    builder.twoColumn(tableText, kotText);
    builder.bold(false);

    const kotDate = kot.createdAt ? new Date(kot.createdAt) : new Date();
    const timeFormatted = kotDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const dateFormatted = kotDate.toLocaleDateString('en-CA'); // YYYY-MM-DD
    const ordStr = kot.orderNumber ? `Ord: #${kot.orderNumber}` : `Ord: #${kot.orderId || ''}`;
    builder.twoColumn(ordStr, `Time: ${timeFormatted}`);

    if (kot.customerName) {
      builder.twoColumn(`Guest: ${kot.customerName}`, `DT: ${dateFormatted}`);
    } else {
      builder.twoColumn(`Type: ${kot.orderType || 'Dine-In'}`, `DT: ${dateFormatted}`);
    }

    if (copies > 1) {
      builder.alignCenter();
      builder.textLine(`--- KITCHEN COPY ${c + 1} OF ${copies} ---`);
      builder.alignLeft();
    }

    builder.divider('-');

    // 3. Itemized List with Prominent Quantities
    builder.bold(true);
    builder.twoColumn('QTY', 'ITEM DESCRIPTION');
    builder.bold(false);
    builder.divider('-');

    if (kot.items && Array.isArray(kot.items)) {
      kot.items.forEach((item: any) => {
        const qtyStr = `[ ${item.quantity || 1} ]`;
        const itemName = item.itemName || 'Item';
        builder.bold(true);
        builder.twoColumn(qtyStr, itemName);
        builder.bold(false);

        if (item.variant) {
          builder.textLine(`     * Variant: ${item.variant}`);
        }
        if (item.selectedModifiers && Array.isArray(item.selectedModifiers) && item.selectedModifiers.length > 0) {
          const modStr = item.selectedModifiers.map((m: any) => m.name || m).join(', ');
          builder.textLine(`     + ${modStr}`);
        }
        if (item.notes || item.specialInstructions) {
          builder.textLine(`     ! Note: ${item.notes || item.specialInstructions}`);
        }
      });
    }

    builder.divider('-');

    // 4. Ticket Totals & Notes
    const totalItems = kot.items?.reduce((sum: number, item: any) => sum + (item.quantity || 1), 0) || 0;
    builder.bold(true);
    builder.twoColumn(`TOTAL ITEMS: ${kot.items?.length || 0}`, `TOTAL QTY: ${totalItems}`);
    builder.bold(false);

    if (kot.notes) {
      builder.divider('-');
      builder.bold(true).textLine('Special Instructions:').bold(false);
      const noteLines = wrapWords(kot.notes, maxChars);
      noteLines.forEach((nl) => builder.textLine(`  ${nl}`));
    }

    builder.divider('=');
    builder.alignCenter();
    builder.textLine('*** KITCHEN PRODUCTION COPY ***');

    builder.feed((settings as any)?.feedLines ?? 3);
    if (settings?.cutPaper ?? true) {
      builder.cut();
    }
  }

  const bytes = builder.getBytes();
  await bluetoothPrinterService.printEscPos(bytes);
  return bluetoothPrinterService.getConnectedPrinterName() || 'Bluetooth Thermal Printer';
}

/**
 * Format and print an Official Receipt / Tax Invoice directly via Web Bluetooth to the thermal printer
 * Formatted exactly according to real Indian hospitality thermal receipt standards (58mm / 80mm)
 */
export async function printBillViaBluetooth(
  bill: CafeBill,
  payment?: CafePayment | null,
  settings?: CafeSettingsConfig | null
): Promise<string> {
  const paperWidth = (settings?.paperWidth as any) || '80mm';
  const is58 = paperWidth === '58mm';
  const maxChars = is58 ? 32 : 48;
  const copies = settings?.receiptCopies === '2' ? 2 : 1;
  const builder = new EscPosBuilder(paperWidth);

  for (let c = 0; c < copies; c++) {
    builder.init();

    // 1. Cafe Branding Header
    builder.alignCenter();
    builder.bold(true).doubleSize(true);
    const cafeName = (settings?.restaurantName || (settings as any)?.cafeName || 'AJALKAR HOTEL & RESTAURANT').toUpperCase();
    builder.textLine(cafeName);
    builder.doubleSize(false).bold(false);

    if (settings?.receiptHeader) {
      const tagLines = wrapWords(settings.receiptHeader, maxChars);
      tagLines.forEach((l) => builder.textLine(l));
    }

    // Street Address & City (Word-wrapped cleanly without splitting words)
    const address = settings?.address || (settings as any)?.cafeAddress;
    if (address) {
      const fullAddr = address + (settings?.pin ? ` - ${settings.pin}` : '');
      const addrLines = wrapWords(fullAddr, maxChars);
      addrLines.forEach((l) => builder.textLine(l));
    }

    // Phone / Contact
    const phone = settings?.phone || (settings as any)?.cafePhone;
    if (phone) {
      builder.textLine(`Tel: ${phone}`);
    }

    // GSTIN Number
    const gstin = settings?.gstNumber || settings?.gst || (settings as any)?.cafeGstin;
    if (gstin) {
      builder.textLine(`GSTIN: ${gstin}`);
    }

    // FSSAI Food License Number (Statutory requirement in India)
    const fssai = (settings as any)?.fssaiNumber || (settings as any)?.fssai;
    if (fssai) {
      builder.textLine(`FSSAI: ${fssai}`);
    }

    if (copies > 1) {
      builder.textLine(`--- COPY ${c + 1} OF ${copies} ---`);
    }

    builder.divider('=');
    builder.bold(true);
    builder.textLine('TAX INVOICE');
    builder.bold(false);
    builder.divider('-');

    // 2. Invoice & Order Metadata (Compact 2-Column Grid)
    builder.alignLeft();
    const invNo = bill.billNumber || `#INV-${bill.id}`;
    const billDate = (bill as any)?.billedAt || bill.createdAt || new Date();
    const dateFormatted = new Date(billDate).toLocaleDateString('en-CA'); // YYYY-MM-DD
    builder.twoColumn(`INV: ${invNo}`, `DT: ${dateFormatted}`);

    const tableStr = bill.tableNumber ? `Table: Table ${bill.tableNumber}` : `Type: ${bill.orderType || 'Dine-In'}`;
    const ordStr = bill.orderNumber ? `Ord: ${bill.orderNumber}` : `Ord: ORD-${bill.orderId || bill.id}`;
    builder.twoColumn(tableStr, ordStr);

    if (bill.customerName) {
      builder.twoColumn(`Guest: ${bill.customerName}`, bill.customerPhone ? `Ph: ${bill.customerPhone}` : '');
    }

    builder.divider('-');

    // 3. Table Items Header
    builder.bold(true);
    if (is58) {
      // 32-character layout: ITEM (20 chars) QTY (4) AMT (8)
      builder.twoColumn('ITEM', 'QTY        AMT');
    } else {
      // 48-character layout: ITEM DESCRIPTION (24) QTY (5) RATE (9) AMOUNT (10)
      builder.twoColumn('ITEM DESCRIPTION', 'QTY     RATE     AMOUNT');
    }
    builder.bold(false);
    builder.divider('-');

    // 4. Item Rows
    if (bill.items && Array.isArray(bill.items)) {
      bill.items.forEach((item: any) => {
        const qty = item.quantity || 1;
        const rate = Number(item.unitPrice ?? item.price ?? 0);
        const total = Number(item.totalPrice ?? item.total ?? (rate * qty));
        const name = item.itemName || 'Item';

        if (is58) {
          // Compact 58mm 2-inch continuous roll
          const rightCol = `${String(qty).padStart(3)}   ${total.toFixed(2).padStart(8)}`;
          const maxNameLen = Math.max(12, 32 - rightCol.length - 1);
          const truncatedName = name.length > maxNameLen ? name.substring(0, maxNameLen - 1) + '.' : name;
          builder.twoColumn(truncatedName, rightCol);
        } else {
          // Standard 80mm 3-inch roll
          const rightCol = `${String(qty).padStart(3)}   ${rate.toFixed(2).padStart(8)}   ${total.toFixed(2).padStart(8)}`;
          const maxNameLen = Math.max(16, 48 - rightCol.length - 1);
          const truncatedName = name.length > maxNameLen ? name.substring(0, maxNameLen - 1) + '.' : name;
          builder.twoColumn(truncatedName, rightCol);
        }

        if (item.selectedModifiers && Array.isArray(item.selectedModifiers) && item.selectedModifiers.length > 0) {
          const modStr = item.selectedModifiers.map((m: any) => m.name || m).join(', ');
          builder.textLine(`  + ${modStr}`);
        }
        if (item.notes) {
          builder.textLine(`  * ${item.notes}`);
        }
      });
    }

    builder.divider('-');

    // 5. Subtotal, Discount & Tax Breakdown
    builder.twoColumn('Subtotal:', `Rs.${Number(bill.subtotal || 0).toFixed(2)}`);

    if (bill.discountAmount && bill.discountAmount > 0) {
      const discPerc = bill.discountPercentage ? ` (${bill.discountPercentage}%)` : '';
      builder.twoColumn(`Discount${discPerc}:`, `-Rs.${Number(bill.discountAmount).toFixed(2)}`);
      const taxable = Math.max(0, Number(bill.subtotal || 0) - Number(bill.discountAmount));
      builder.twoColumn('Net Taxable Base:', `Rs.${taxable.toFixed(2)}`);
    }

    const gstRate = bill.gstRate ?? (settings?.taxRate ?? 5);
    const halfGstRate = (gstRate / 2).toFixed(1);
    const halfGstAmt = bill.gstAmount ? (Number(bill.gstAmount) / 2).toFixed(2) : ((Number(bill.cgstAmount) || 0)).toFixed(2);

    if (Number(halfGstAmt) > 0 || bill.cgstAmount) {
      builder.twoColumn(`CGST (${halfGstRate}%):`, `+Rs.${halfGstAmt}`);
      builder.twoColumn(`SGST (${halfGstRate}%):`, `+Rs.${halfGstAmt}`);
    } else if (bill.gstAmount && Number(bill.gstAmount) > 0) {
      builder.twoColumn(`GST (${gstRate}%):`, `+Rs.${Number(bill.gstAmount).toFixed(2)}`);
    }

    if (bill.serviceChargeAmount && bill.serviceChargeAmount > 0) {
      builder.twoColumn('Service Charge:', `+Rs.${Number(bill.serviceChargeAmount).toFixed(2)}`);
    }

    if (bill.roundOff && bill.roundOff !== 0) {
      const sign = bill.roundOff > 0 ? '+' : '';
      builder.twoColumn('Round-Off:', `${sign}Rs.${Number(bill.roundOff).toFixed(2)}`);
    }

    builder.divider('-');

    // 6. Grand Total (Bold, Prominent)
    builder.bold(true);
    const grandTotal = bill.grandTotal ?? (bill as any).finalTotal ?? (bill as any).totalAmount ?? 0;
    builder.twoColumn('GRAND TOTAL:', `Rs.${Number(grandTotal).toFixed(2)}`);
    builder.bold(false);
    builder.divider('=');

    // 7. Payment Tender & Status
    const pMethod = payment?.paymentMethod || (payment as any)?.method || bill.paymentMethod || 'CASH';
    const isPaid = bill.status === 'PAID' || Boolean(payment);
    const statusText = isPaid ? 'Status: [PAID]' : 'Status: [UNPAID]';
    builder.twoColumn(`Pay: ${pMethod}`, statusText);

    if (payment?.tenderedAmount && payment.tenderedAmount > 0) {
      builder.twoColumn('Cash Received:', `Rs.${Number(payment.tenderedAmount).toFixed(2)}`);
      const change = payment.changeAmount ?? Math.max(0, payment.tenderedAmount - (payment.amount || grandTotal));
      builder.twoColumn('Change Returned:', `Rs.${Number(change).toFixed(2)}`);
    }
    if (payment?.transactionRef) {
      builder.twoColumn('Txn Ref:', payment.transactionRef);
    }

    builder.divider('-');

    // 8. Polite Customer Footer Message (Word-wrapped cleanly)
    builder.alignCenter();
    const footerMsg = settings?.receiptFooter || 'Thank you for dining with us! Please visit again.';
    const footerLines = wrapWords(footerMsg, maxChars);
    footerLines.forEach((l) => builder.textLine(l));

    builder.feed((settings as any)?.feedLines ?? 3);
    if (settings?.cutPaper ?? true) {
      builder.cut();
    }

    const payMethod = payment?.paymentMethod || (payment as any)?.method;
    if (settings?.openCashDrawer && (payMethod === 'CASH' || !payment)) {
      builder.kickCashDrawer();
    }
  }

  const bytes = builder.getBytes();
  await bluetoothPrinterService.printEscPos(bytes);
  return bluetoothPrinterService.getConnectedPrinterName() || 'Bluetooth Thermal Printer';
}
