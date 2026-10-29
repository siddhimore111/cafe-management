import { CafeKOT, CafeBill, CafePayment, CafeSettingsConfig } from '../types';
import { bluetoothPrinterService, EscPosBuilder } from './bluetoothPrinterService';

/**
 * Format and print a Kitchen Order Ticket (KOT) directly via Web Bluetooth to the thermal printer
 */
export async function printKotViaBluetooth(
  kot: CafeKOT,
  settings?: CafeSettingsConfig | null
): Promise<string> {
  const paperWidth = (settings?.paperWidth as any) || '80mm';
  const copies = settings?.kotCopies ? parseInt(settings.kotCopies.replace(/\D/g, '')) || 1 : 1;
  const builder = new EscPosBuilder(paperWidth);

  for (let c = 0; c < copies; c++) {
    builder.init();
    builder.alignCenter();
    builder.bold(true).doubleSize(true);
    builder.textLine(settings?.restaurantName || (settings as any)?.cafeName || 'KITCHEN ORDER TICKET');
    builder.doubleSize(false).bold(false);

    if (copies > 1) {
      builder.textLine(`--- COPY ${c + 1} OF ${copies} ---`);
    }
    builder.textLine(
      kot.createdAt
        ? new Date(kot.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
        : new Date().toLocaleString('en-IN')
    );
    builder.divider('=');

    builder.alignLeft();
    builder.twoColumn(`KOT: ${kot.kotNumber}`, `Order: #${kot.orderNumber}`);
    builder.bold(true);
    builder.twoColumn(
      `Table: ${kot.tableNumber ? `TABLE ${kot.tableNumber}` : kot.orderType || 'TAKEAWAY'}`,
      kot.orderType ? `[${kot.orderType}]` : ''
    );
    builder.bold(false);

    if (kot.customerName) {
      builder.textLine(`Guest: ${kot.customerName} ${kot.customerPhone ? `(${kot.customerPhone})` : ''}`);
    }
    if (kot.deliveryAddress) {
      builder.textLine(`Address: ${kot.deliveryAddress}`);
    }

    builder.divider('-');
    builder.bold(true);
    builder.twoColumn('ITEMS TO PREPARE', 'QTY');
    builder.bold(false);
    builder.divider('-');

    if (kot.items && Array.isArray(kot.items)) {
      kot.items.forEach((item: any) => {
        const itemLine = `${item.itemName}`;
        const qtyLine = `x ${item.quantity || 1}`;
        builder.bold(true);
        builder.twoColumn(itemLine, qtyLine);
        builder.bold(false);

        if (item.selectedModifiers && Array.isArray(item.selectedModifiers) && item.selectedModifiers.length > 0) {
          const modStr = item.selectedModifiers.map((m: any) => m.name || m).join(', ');
          builder.textLine(`  + ${modStr}`);
        }
        if (item.notes) {
          builder.textLine(`  Note: ${item.notes}`);
        }
      });
    }

    builder.divider('-');
    if (kot.notes) {
      builder.bold(true).textLine(`Kitchen Notes: ${kot.notes}`).bold(false);
      builder.divider('-');
    }

    const totalItems = kot.items?.reduce((sum, item) => sum + (item.quantity || 1), 0) || 0;
    builder.alignCenter().bold(true);
    builder.textLine(`TOTAL ITEMS: ${totalItems}`);
    builder.bold(false);

    builder.feed((settings as any)?.feedLines ?? 3);
    if (settings?.cutPaper ?? true) {
      builder.cut();
    }
  }

  const bytes = builder.getBytes();
  await bluetoothPrinterService.printEscPos(bytes);
  return bluetoothPrinterService.getConnectedPrinterName() || 'Bluetooth Printer';
}

/**
 * Format and print an Official Receipt/Bill directly via Web Bluetooth to the thermal printer
 */
export async function printBillViaBluetooth(
  bill: CafeBill,
  payment?: CafePayment | null,
  settings?: CafeSettingsConfig | null
): Promise<string> {
  const paperWidth = (settings?.paperWidth as any) || '80mm';
  const copies = settings?.receiptCopies === '2' ? 2 : 1;
  const builder = new EscPosBuilder(paperWidth);

  for (let c = 0; c < copies; c++) {
    builder.init();

    // Header
    builder.alignCenter();
    builder.bold(true).doubleSize(true);
    builder.textLine(settings?.restaurantName || (settings as any)?.cafeName || 'CAFE & RESTAURANT');
    builder.doubleSize(false).bold(false);

    if (settings?.receiptHeader) {
      builder.textLine(settings.receiptHeader);
    }
    if (settings?.address || (settings as any)?.cafeAddress) {
      builder.textLine(settings?.address || (settings as any)?.cafeAddress);
    }
    if (settings?.phone || (settings as any)?.cafePhone) {
      builder.textLine(`Tel: ${settings?.phone || (settings as any)?.cafePhone}`);
    }
    if (settings?.gstNumber || settings?.gst || (settings as any)?.cafeGstin) {
      builder.textLine(`GSTIN: ${settings?.gstNumber || settings?.gst || (settings as any)?.cafeGstin}`);
    }

    if (copies > 1) {
      builder.textLine(`--- COPY ${c + 1} OF ${copies} ---`);
    }

    builder.divider('=');

    // Meta details
    builder.alignLeft();
    builder.twoColumn(`Bill: ${bill.billNumber || bill.id}`, `Table: ${bill.tableNumber || (bill as any)?.tableName || 'Dine-In'}`);
    const billDate = (bill as any)?.billedAt || bill.createdAt;
    builder.textLine(
      `Date: ${billDate ? new Date(billDate).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' }) : new Date().toLocaleString('en-IN')}`
    );
    if (bill.customerName) {
      builder.textLine(`Customer: ${bill.customerName} ${bill.customerPhone ? `(${bill.customerPhone})` : ''}`);
    }

    builder.divider('-');
    builder.bold(true);
    builder.twoColumn('ITEM [QTY x RATE]', 'AMOUNT');
    builder.bold(false);
    builder.divider('-');

    // Items
    if (bill.items && Array.isArray(bill.items)) {
      bill.items.forEach((item: any) => {
        const rate = item.unitPrice ?? item.price ?? 0;
        const total = item.totalPrice ?? item.total ?? (rate * (item.quantity || 1));
        const lineLeft = `${item.itemName} (${item.quantity} x Rs.${Number(rate).toFixed(2)})`;
        const lineRight = `Rs.${Number(total).toFixed(2)}`;
        builder.twoColumn(lineLeft, lineRight);

        if (item.selectedModifiers && Array.isArray(item.selectedModifiers) && item.selectedModifiers.length > 0) {
          const modStr = item.selectedModifiers.map((m: any) => m.name || m).join(', ');
          builder.textLine(`  + ${modStr}`);
        }
      });
    }

    builder.divider('-');
    builder.alignRight();
    builder.twoColumn('Subtotal:', `Rs.${Number(bill.subtotal || 0).toFixed(2)}`);

    if (bill.discountAmount && bill.discountAmount > 0) {
      builder.twoColumn('Discount:', `-Rs.${Number(bill.discountAmount).toFixed(2)}`);
    }
    if (bill.cgstAmount && bill.cgstAmount > 0) {
      builder.twoColumn('CGST:', `Rs.${Number(bill.cgstAmount).toFixed(2)}`);
    }
    if (bill.sgstAmount && bill.sgstAmount > 0) {
      builder.twoColumn('SGST:', `Rs.${Number(bill.sgstAmount).toFixed(2)}`);
    }
    if ((bill as any).deliveryCharge && (bill as any).deliveryCharge > 0) {
      builder.twoColumn('Delivery Fee:', `Rs.${Number((bill as any).deliveryCharge).toFixed(2)}`);
    }

    builder.divider('=');
    builder.bold(true).doubleSize(true);
    const grandTotal = bill.grandTotal ?? (bill as any).finalTotal ?? (bill as any).totalAmount ?? 0;
    builder.twoColumn('TOTAL:', `Rs.${Number(grandTotal).toFixed(2)}`);
    builder.doubleSize(false).bold(false);
    builder.divider('=');

    // Payment Info
    if (payment) {
      builder.alignLeft();
      const pMethod = payment.paymentMethod || (payment as any).method || 'PAID';
      builder.twoColumn('Payment Method:', `${pMethod}`);
      if (payment.tenderedAmount && payment.tenderedAmount > 0) {
        builder.twoColumn('Cash Tendered:', `Rs.${Number(payment.tenderedAmount).toFixed(2)}`);
        const change = (payment.changeAmount ?? Math.max(0, payment.tenderedAmount - (payment.amount || grandTotal)));
        builder.twoColumn('Change Return:', `Rs.${Number(change).toFixed(2)}`);
      }
      if (payment.transactionRef) {
        builder.textLine(`Txn Ref: ${payment.transactionRef}`);
      }
      builder.divider('-');
    }

    // Footer
    builder.alignCenter();
    builder.textLine(settings?.receiptFooter || 'Thank you for dining with us! Please visit again.');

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
