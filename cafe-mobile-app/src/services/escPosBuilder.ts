import { CafeKOT, CafeBill, CafeSettingsConfig } from '../types';

export type PaperWidth = '58mm' | '80mm';

/**
 * ESC/POS Command Generator for 58mm and 80mm thermal receipt printers.
 * Generates raw bytes (Uint8Array), Base64 payload, and human-readable receipt text.
 */
export class EscPosBuilder {
  private buffer: number[] = [];
  public width: number;
  public paperWidth: PaperWidth;

  constructor(paperWidth: PaperWidth = '80mm') {
    this.paperWidth = paperWidth;
    // 58mm typically supports 32 monospace characters per line.
    // 80mm typically supports 48 monospace characters per line.
    this.width = paperWidth === '58mm' ? 32 : 48;
    this.init();
  }

  /**
   * ESC @ : Initialize printer
   */
  public init(): EscPosBuilder {
    this.buffer.push(0x1b, 0x40);
    return this;
  }

  /**
   * ESC a 1 : Align center
   */
  public alignCenter(): EscPosBuilder {
    this.buffer.push(0x1b, 0x61, 0x01);
    return this;
  }

  /**
   * ESC a 0 : Align left
   */
  public alignLeft(): EscPosBuilder {
    this.buffer.push(0x1b, 0x61, 0x00);
    return this;
  }

  /**
   * ESC a 2 : Align right
   */
  public alignRight(): EscPosBuilder {
    this.buffer.push(0x1b, 0x61, 0x02);
    return this;
  }

  /**
   * ESC E n : Bold text mode
   */
  public bold(enable: boolean = true): EscPosBuilder {
    this.buffer.push(0x1b, 0x45, enable ? 0x01 : 0x00);
    return this;
  }

  /**
   * GS ! n : Double height + width (Headline)
   */
  public doubleSize(enable: boolean = true): EscPosBuilder {
    this.buffer.push(0x1d, 0x21, enable ? 0x11 : 0x00);
    return this;
  }

  /**
   * Append raw text string encoded as ASCII/UTF-8 bytes
   */
  public text(str: string): EscPosBuilder {
    for (let i = 0; i < str.length; i++) {
      const code = str.charCodeAt(i);
      // Replace Indian Rupee symbol with 'Rs.' for standard ESC/POS character sets
      if (code === 8377 || str[i] === '₹') {
        this.buffer.push(0x52, 0x73, 0x2e); // 'Rs.'
      } else if (code < 128) {
        this.buffer.push(code);
      } else {
        // Fallback for non-ASCII
        this.buffer.push(0x20);
      }
    }
    return this;
  }

  /**
   * Append text line followed by newline LF (0x0A)
   */
  public textLine(str: string = ''): EscPosBuilder {
    this.text(str);
    this.buffer.push(0x0a);
    return this;
  }

  /**
   * Add horizontal divider line
   */
  public divider(char: string = '-'): EscPosBuilder {
    const line = char.repeat(this.width);
    return this.textLine(line);
  }

  /**
   * Format two columns aligned to the left and right margins
   */
  public twoColumn(left: string, right: string): EscPosBuilder {
    const leftTrim = left.replace(/₹/g, 'Rs.');
    const rightTrim = right.replace(/₹/g, 'Rs.');
    const spaceCount = Math.max(1, this.width - leftTrim.length - rightTrim.length);
    const line = leftTrim + ' '.repeat(spaceCount) + rightTrim;
    return this.textLine(line);
  }

  /**
   * Format three columns (Item, Qty, Total)
   */
  public threeColumn(col1: string, col2: string, col3: string): EscPosBuilder {
    const col2Width = 8;
    const col3Width = 10;
    const col1Width = Math.max(10, this.width - col2Width - col3Width);

    const c1 = col1.padEnd(col1Width).substring(0, col1Width);
    const c2 = col2.padStart(col2Width).substring(0, col2Width);
    const c3 = col3.padStart(col3Width).substring(0, col3Width);

    return this.textLine(c1 + c2 + c3);
  }

  /**
   * Line feeds
   */
  public feed(lines: number = 3): EscPosBuilder {
    for (let i = 0; i < lines; i++) {
      this.buffer.push(0x0a);
    }
    return this;
  }

  /**
   * GS V 66 0 : Cut paper command
   */
  public cut(): EscPosBuilder {
    this.buffer.push(0x1d, 0x56, 0x42, 0x00);
    return this;
  }

  /**
   * ESC p 0 25 250 : Kick cash drawer pulse
   */
  public kickCashDrawer(): EscPosBuilder {
    this.buffer.push(0x1b, 0x70, 0x00, 0x19, 0xfa);
    return this;
  }

  /**
   * Get raw byte buffer
   */
  public getBytes(): Uint8Array {
    return new Uint8Array(this.buffer);
  }

  /**
   * Get Base64 encoded payload for Bluetooth serial transmission
   */
  public getBase64(): string {
    const bytes = this.getBytes();
    let binary = '';
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }
}

/**
 * Builds ESC/POS bytes for Kitchen Order Ticket (KOT)
 */
export function buildKotEscPos(
  kot: CafeKOT,
  settings?: CafeSettingsConfig | null,
  paperWidth: PaperWidth = '80mm'
): Uint8Array {
  const builder = new EscPosBuilder(paperWidth);

  builder.init();
  builder.alignCenter();
  builder.bold(true).doubleSize(true);
  builder.textLine(settings?.restaurantName || 'KITCHEN ORDER TICKET');
  builder.doubleSize(false).bold(false);

  const timestamp = kot.createdAt
    ? new Date(kot.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
    : new Date().toLocaleString('en-IN');
  builder.textLine(timestamp);
  builder.divider('=');

  // Order & Table info
  builder.alignLeft();
  builder.twoColumn(`KOT: ${kot.id || kot.orderNumber}`, `Order: #${kot.orderNumber}`);
  builder.bold(true);
  builder.twoColumn(
    `Table: ${kot.tableNumber ? `TABLE ${kot.tableNumber}` : kot.orderType || 'TAKEAWAY'}`,
    kot.orderType ? `[${kot.orderType}]` : ''
  );
  builder.bold(false);

  builder.divider('-');
  builder.bold(true);
  builder.twoColumn('ITEMS TO PREPARE', 'QTY');
  builder.bold(false);
  builder.divider('-');

  // Items
  if (kot.items && Array.isArray(kot.items)) {
    kot.items.forEach((item: any) => {
      builder.bold(true);
      builder.twoColumn(item.itemName, `x ${item.quantity || 1}`);
      builder.bold(false);

      if (item.variant) {
        builder.textLine(`  Variant: ${item.variant}`);
      }
      if (item.specialInstructions || item.notes) {
        builder.textLine(`  Note: ${item.specialInstructions || item.notes}`);
      }
    });
  }

  builder.divider('-');
  const totalQty = kot.items?.reduce((sum, item) => sum + (item.quantity || 1), 0) || 0;
  builder.alignCenter().bold(true);
  builder.textLine(`TOTAL ITEMS: ${totalQty}`);
  builder.bold(false);

  builder.feed(3);
  builder.cut();

  return builder.getBytes();
}

/**
 * Builds ESC/POS bytes for Official Cafe Bill & Tax Invoice
 */
export function buildBillEscPos(
  bill: CafeBill,
  payment?: {
    method?: string;
    amount?: number;
    tendered?: number;
    change?: number;
    txnRef?: string;
  } | null,
  settings?: CafeSettingsConfig | null,
  paperWidth: PaperWidth = '80mm'
): Uint8Array {
  const builder = new EscPosBuilder(paperWidth);
  const cafeName = settings?.restaurantName || 'AJALKAR CAFE & BISTRO';
  const address = settings?.address || 'Main High Street, Pune';
  const phone = settings?.phone || '9876543210';
  const gstin = settings?.gstin || (settings as any)?.gstNumber || '27AAAAA0000A1Z5';

  builder.init();

  // Cafe Header
  builder.alignCenter();
  builder.bold(true).doubleSize(true);
  builder.textLine(cafeName.toUpperCase());
  builder.doubleSize(false).bold(false);

  if (settings?.receiptHeader) {
    builder.textLine(settings.receiptHeader);
  }
  builder.textLine(address);
  builder.textLine(`Ph: ${phone}`);
  builder.textLine(`GSTIN: ${gstin}`);
  builder.divider('=');

  // Metadata
  builder.alignLeft();
  builder.twoColumn(`Invoice: ${bill.billNumber}`, `Order: #${bill.orderNumber}`);
  builder.twoColumn(
    `Table: ${bill.tableNumber ? `Table ${bill.tableNumber}` : 'Takeaway'}`,
    `Type: ${bill.orderType || (bill.tableNumber ? 'DINE-IN' : 'TAKEAWAY')}`
  );
  builder.textLine(
    `Date: ${new Date(bill.createdAt).toLocaleDateString()} ${new Date(bill.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
  );
  if (bill.customerName) {
    builder.textLine(`Customer: ${bill.customerName} ${bill.customerPhone ? `(${bill.customerPhone})` : ''}`);
  }

  builder.divider('-');
  builder.bold(true);
  builder.twoColumn('ITEM [QTY x RATE]', 'AMOUNT');
  builder.bold(false);
  builder.divider('-');

  // Item list
  if (bill.items && Array.isArray(bill.items)) {
    bill.items.forEach((item: any) => {
      const left = `${item.itemName} (${item.quantity} x Rs.${Number(item.unitPrice).toFixed(2)})`;
      const right = `Rs.${Number(item.totalPrice).toFixed(2)}`;
      builder.twoColumn(left, right);
    });
  } else {
    builder.twoColumn('Order Items Subtotal', `Rs.${Number(bill.subtotal || 0).toFixed(2)}`);
  }

  builder.divider('-');
  builder.alignRight();
  builder.twoColumn('Subtotal:', `Rs.${Number(bill.subtotal || 0).toFixed(2)}`);

  if (bill.discountAmount && bill.discountAmount > 0) {
    const discLabel = `Discount ${bill.discountPercentage ? `(${bill.discountPercentage}%)` : ''}:`;
    builder.twoColumn(discLabel, `-Rs.${Number(bill.discountAmount).toFixed(2)}`);
  }

  if (bill.gstAmount && Number(bill.gstAmount) > 0) {
    const halfRate = (bill.gstRate ? bill.gstRate / 2 : 2.5).toFixed(1);
    const halfAmt = (Number(bill.gstAmount) / 2).toFixed(2);
    builder.twoColumn(`CGST (${halfRate}%):`, `Rs.${halfAmt}`);
    builder.twoColumn(`SGST (${halfRate}%):`, `Rs.${halfAmt}`);
  }

  if (bill.serviceChargeAmount && bill.serviceChargeAmount > 0) {
    builder.twoColumn(`Service Charge:`, `Rs.${Number(bill.serviceChargeAmount).toFixed(2)}`);
  }

  if (bill.roundOff && bill.roundOff !== 0) {
    builder.twoColumn('Round-Off:', `${bill.roundOff >= 0 ? '+' : ''}Rs.${bill.roundOff.toFixed(2)}`);
  }

  builder.divider('=');
  builder.bold(true).doubleSize(true);
  builder.twoColumn('GRAND TOTAL:', `Rs.${Number(bill.grandTotal).toFixed(2)}`);
  builder.doubleSize(false).bold(false);
  builder.divider('=');

  // Payment Status
  const payMethod = payment?.method || bill.paymentMethod || 'CASH';
  const isCashPay = payMethod.toUpperCase().includes('CASH');
  builder.twoColumn(`PAID VIA: ${payMethod}`, '[SUCCESS]');
  if (payment?.tendered && isCashPay) {
    builder.twoColumn('Cash Tendered:', `Rs.${payment.tendered.toFixed(2)}`);
    builder.twoColumn('Change Returned:', `Rs.${(payment.change || 0).toFixed(2)}`);
  }
  if (payment?.txnRef) {
    builder.textLine(`Txn Ref: ${payment.txnRef}`);
  }

  // Footer
  builder.feed(1);
  builder.alignCenter();
  builder.textLine(`"${settings?.receiptFooter || 'Thank you for dining with us! Please visit again.'}"`);
  builder.textLine('Powered by Ajalkar Cafe POS');

  builder.feed(3);
  if (isCashPay) {
    builder.kickCashDrawer();
  }
  builder.cut();

  return builder.getBytes();
}
