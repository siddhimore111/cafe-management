import { CafeBill, CafeKOT, CafeSettingsConfig } from '../types';
import { PaperWidth } from './escPosBuilder';
import { translateText } from '../i18n';

function escapeHtml(text?: string | null): string {
  if (!text) return '';
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Generate high-contrast, perfectly-aligned HTML receipt for thermal printers (58mm / 80mm).
 * Designed for continuous thermal roll paper with zero page margins.
 */
export function generateBillThermalHtml(
  bill: CafeBill,
  paymentInfo?: any,
  settings?: CafeSettingsConfig | null,
  paperWidth: PaperWidth = '80mm'
): string {
  const is58 = paperWidth === '58mm';
  const cafeName = escapeHtml(settings?.restaurantName || 'AJALKAR CAFE & BISTRO');
  const headerTag = escapeHtml(settings?.receiptHeader || 'A Taste of Pure Coffee & Bistro Delights');
  const address = escapeHtml(settings?.address || 'Main High Street, Pune');
  const phone = escapeHtml(settings?.phone || '9876543210');
  const gstin = escapeHtml(settings?.gstin || (settings as any)?.gstNumber || '27AAAAA0000A1Z5');
  const footerNote = escapeHtml(settings?.receiptFooter || 'Thank you for dining with us! Please visit again.');

  const billDate = new Date(bill.createdAt || Date.now());
  const formattedDate = billDate.toLocaleDateString();
  const formattedTime = billDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const method = escapeHtml(paymentInfo?.method || bill.paymentMethod || 'CASH');
  const grandTotal = (bill.grandTotal || 0).toFixed(2);
  const subtotal = (bill.subtotal || 0).toFixed(2);
  const discountAmount = bill.discountAmount || 0;
  const taxable = Math.max(0, (bill.subtotal || 0) - discountAmount).toFixed(2);
  const halfGstRate = (bill.gstRate ? bill.gstRate / 2 : 2.5).toFixed(1);
  const halfGstAmount = (bill.gstAmount ? bill.gstAmount / 2 : 0).toFixed(2);
  const roundOff = bill.roundOff || 0;

  const contentWidth = is58 ? '48mm' : '72mm';
  const baseFontSize = is58 ? '10px' : '12px';
  const titleFontSize = is58 ? '14px' : '17px';
  const grandTotalFontSize = is58 ? '14px' : '17px';

  let itemsRowsHtml = '';
  if (bill.items && bill.items.length > 0) {
    itemsRowsHtml = bill.items
      .map((it) => {
        const name = escapeHtml(it.itemName);
        const qty = it.quantity;
        const rate = it.unitPrice.toFixed(2);
        const total = it.totalPrice.toFixed(2);

        if (is58) {
          return `
            <tr>
              <td colspan="3" class="bold" style="padding-top: 3px;">${name}</td>
            </tr>
            <tr style="border-bottom: 1px dotted #ccc;">
              <td style="color: #444; font-size: 9px; padding-bottom: 3px;">${qty} &times; &#8377;${rate}</td>
              <td></td>
              <td class="text-right bold" style="padding-bottom: 3px;">&#8377;${total}</td>
            </tr>
          `;
        } else {
          return `
            <tr style="border-bottom: 1px dotted #ddd;">
              <td class="bold" style="padding: 3px 0;">${name}</td>
              <td class="text-center" style="padding: 3px 0;">${qty}</td>
              <td class="text-right" style="padding: 3px 0;">&#8377;${rate}</td>
              <td class="text-right bold" style="padding: 3px 0;">&#8377;${total}</td>
            </tr>
          `;
        }
      })
      .join('');
  } else {
    itemsRowsHtml = `
      <tr>
        <td colspan="${is58 ? 3 : 4}" style="padding: 4px 0;">Summary Items</td>
        <td class="text-right bold">&#8377;${subtotal}</td>
      </tr>
    `;
  }

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Receipt - ${escapeHtml(bill.billNumber)}</title>
  <style>
    @page {
      size: ${paperWidth} auto;
      margin: 0;
    }
    @media print {
      body {
        width: ${contentWidth};
        margin: 0 auto;
        padding: 3mm 1mm;
      }
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    body {
      font-family: 'Courier New', Courier, monospace, sans-serif;
      font-size: ${baseFontSize};
      line-height: 1.3;
      color: #000000;
      background: #ffffff;
      width: ${contentWidth};
      margin: 0 auto;
      padding: 4mm 2mm 15mm 2mm;
      -webkit-print-color-adjust: exact;
    }
    .text-center { text-align: center; }
    .text-right { text-align: right; }
    .text-left { text-align: left; }
    .bold { font-weight: bold; }
    .header-box {
      text-align: center;
      margin-bottom: 6px;
    }
    .cafe-title {
      font-size: ${titleFontSize};
      font-weight: 900;
      letter-spacing: 0.5px;
      margin-bottom: 2px;
    }
    .header-tag {
      font-size: 9px;
      font-style: italic;
      margin-bottom: 2px;
    }
    .meta-text {
      font-size: 9px;
      line-height: 1.2;
    }
    .dashed-divider {
      border-top: 1px dashed #000000;
      margin: 5px 0;
    }
    .solid-divider {
      border-top: 1px solid #000000;
      margin: 4px 0;
    }
    .double-divider {
      border-top: 2px solid #000000;
      margin: 5px 0;
    }
    .info-table {
      width: 100%;
      font-size: ${is58 ? '9px' : '10px'};
      margin: 4px 0;
    }
    .info-table td {
      vertical-align: top;
      padding: 1px 0;
    }
    .items-table {
      width: 100%;
      border-collapse: collapse;
      margin: 4px 0;
    }
    .items-table th {
      border-bottom: 1px dashed #000000;
      padding: 3px 0;
      font-size: ${is58 ? '9px' : '10px'};
      font-weight: bold;
    }
    .totals-table {
      width: 100%;
      margin: 4px 0;
      font-size: ${is58 ? '9px' : '11px'};
    }
    .totals-table td {
      padding: 1px 0;
    }
    .grand-total-row {
      font-size: ${grandTotalFontSize};
      font-weight: 900;
    }
    .payment-box {
      border: 1px dashed #000;
      padding: 4px 6px;
      margin: 6px 0;
      font-size: ${is58 ? '9px' : '10px'};
    }
    .footer-box {
      text-align: center;
      margin-top: 8px;
      font-size: 9px;
    }
    .badge {
      display: inline-block;
      border: 1px solid #000;
      padding: 1px 4px;
      font-size: 8px;
      font-weight: bold;
      margin-bottom: 4px;
    }
  </style>
</head>
<body>
  <div class="header-box">
    <div class="badge">${escapeHtml(translateText('ORIGINAL TAX INVOICE'))}</div>
    <div class="cafe-title">${cafeName.toUpperCase()}</div>
    ${headerTag ? `<div class="header-tag">${headerTag}</div>` : ''}
    <div class="meta-text">${address}</div>
    <div class="meta-text">Ph: ${phone}</div>
    <div class="meta-text bold">GSTIN: ${gstin}</div>
  </div>

  <div class="dashed-divider"></div>

  <table class="info-table">
    <tr>
      <td class="bold">${escapeHtml(translateText('Inv'))}: ${escapeHtml(bill.billNumber)}</td>
      <td class="text-right">${formattedDate} ${formattedTime}</td>
    </tr>
    <tr>
      <td>${escapeHtml(translateText('Order'))}: #${escapeHtml(String(bill.orderNumber))}</td>
      <td class="text-right bold">${escapeHtml(translateText(bill.orderType || (bill.tableNumber ? 'DINE-IN' : 'TAKEAWAY')))}</td>
    </tr>
    ${
      bill.tableNumber
        ? `<tr><td>${escapeHtml(translateText('Table'))}: <span class="bold">${escapeHtml(translateText('Table'))} ${escapeHtml(String(bill.tableNumber))}</span></td><td></td></tr>`
        : ''
    }
    <tr>
      <td colspan="2">${escapeHtml(translateText('Guest'))}: ${escapeHtml(bill.customerName || 'Valued Guest')}${bill.customerPhone ? ` (${escapeHtml(bill.customerPhone)})` : ''}</td>
    </tr>
  </table>

  <div class="dashed-divider"></div>

  <table class="items-table">
    <thead>
      ${
        is58
          ? `<tr>
              <th class="text-left">ITEM</th>
              <th></th>
              <th class="text-right">AMOUNT</th>
            </tr>`
          : `<tr>
              <th class="text-left" style="width: 50%;">ITEM</th>
              <th class="text-center" style="width: 15%;">QTY</th>
              <th class="text-right" style="width: 15%;">RATE</th>
              <th class="text-right" style="width: 20%;">TOTAL</th>
            </tr>`
      }
    </thead>
    <tbody>
      ${itemsRowsHtml}
    </tbody>
  </table>

  <div class="dashed-divider"></div>

  <table class="totals-table">
    <tr>
      <td>${escapeHtml(translateText('Subtotal'))}:</td>
      <td class="text-right bold">&#8377;${subtotal}</td>
    </tr>
    ${
      discountAmount > 0
        ? `<tr>
            <td>${escapeHtml(translateText('Discount'))} ${bill.discountPercentage ? `(${bill.discountPercentage}%)` : 'Flat'}:</td>
            <td class="text-right bold">- &#8377;${discountAmount.toFixed(2)}</td>
          </tr>
          <tr>
            <td>${escapeHtml(translateText('Taxable Amount'))}:</td>
            <td class="text-right">&#8377;${taxable}</td>
          </tr>`
        : ''
    }
    ${
      bill.gstRate > 0 || Number(bill.gstAmount) > 0
        ? `<tr>
            <td>CGST (${halfGstRate}%):</td>
            <td class="text-right">&#8377;${halfGstAmount}</td>
          </tr>
          <tr>
            <td>SGST (${halfGstRate}%):</td>
            <td class="text-right">&#8377;${halfGstAmount}</td>
          </tr>`
        : ''
    }
    ${
      bill.serviceChargeAmount > 0
        ? `<tr>
            <td>${escapeHtml(translateText('Service Charge'))} (${bill.serviceChargeRate}%):</td>
            <td class="text-right">&#8377;${bill.serviceChargeAmount.toFixed(2)}</td>
          </tr>`
        : ''
    }
    ${
      roundOff !== 0
        ? `<tr>
            <td>${escapeHtml(translateText('Round Off'))}:</td>
            <td class="text-right">${roundOff >= 0 ? '+' : ''}&#8377;${roundOff.toFixed(2)}</td>
          </tr>`
        : ''
    }
  </table>

  <div class="double-divider"></div>

  <table class="totals-table">
    <tr class="grand-total-row">
      <td>${escapeHtml(translateText('GRAND TOTAL'))}:</td>
      <td class="text-right">&#8377;${grandTotal}</td>
    </tr>
  </table>

  <div class="double-divider"></div>

  <div class="payment-box">
    <div>${escapeHtml(translateText('Payment'))}: <span class="bold">${escapeHtml(translateText(method))} &bull; ${escapeHtml(translateText('SUCCESS'))}</span></div>
    <div>${escapeHtml(translateText('Amount Paid'))}: <span class="bold">&#8377;${grandTotal}</span></div>
    ${
      method.toUpperCase().includes('CASH') && paymentInfo?.tendered
        ? `<div>${escapeHtml(translateText('Cash Received'))}: &#8377;${paymentInfo.tendered.toFixed(2)}</div>
           <div>${escapeHtml(translateText('Change Returned'))}: &#8377;${(paymentInfo.change || 0).toFixed(2)}</div>`
        : ''
    }
    ${paymentInfo?.txnRef ? `<div>${escapeHtml(translateText('Txn Ref'))}: ${escapeHtml(paymentInfo.txnRef)}</div>` : ''}
  </div>

  <div class="footer-box">
    <div>&ldquo;${footerNote}&rdquo;</div>
    <div style="margin-top: 4px; font-weight: bold;">*** AJALKAR CAFE POS ***</div>
    <div style="font-size: 8px; color: #555;">Wireless Mobile Bluetooth Thermal Print</div>
  </div>
</body>
</html>`;
}

/**
 * Generate Kitchen Order Ticket (KOT) HTML for thermal roll printers
 */
export function generateKotThermalHtml(
  kot: CafeKOT,
  settings?: CafeSettingsConfig | null,
  paperWidth: PaperWidth = '80mm'
): string {
  const is58 = paperWidth === '58mm';
  const cafeName = escapeHtml(settings?.restaurantName || 'AJALKAR CAFE');
  const kotDate = new Date(kot.createdAt || Date.now());
  const formattedDate = kotDate.toLocaleDateString();
  const formattedTime = kotDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const kotNum = escapeHtml(kot.kotNumber || kot.orderNumber || String(kot.id));
  const tableDisplay = kot.tableNumber
    ? `TABLE ${escapeHtml(String(kot.tableNumber))}`
    : kot.tableName
    ? escapeHtml(kot.tableName).toUpperCase()
    : 'TAKEAWAY';

  const orderType = escapeHtml(kot.orderType || (kot.tableNumber ? 'DINE-IN' : 'TAKEAWAY'));
  const contentWidth = is58 ? '48mm' : '72mm';

  let itemsHtml = '';
  let totalQty = 0;

  if (kot.items && kot.items.length > 0) {
    itemsHtml = kot.items
      .map((it) => {
        totalQty += it.quantity;
        const name = escapeHtml(it.itemName);
        const notes = it.notes ? escapeHtml(it.notes) : null;

        return `
          <tr style="border-bottom: 1px dashed #000;">
            <td style="width: 25%; font-size: ${is58 ? '14px' : '16px'}; font-weight: 900; vertical-align: top; padding: 4px 0;">
              [ ${it.quantity} ]
            </td>
            <td style="width: 75%; font-size: ${is58 ? '12px' : '14px'}; font-weight: bold; padding: 4px 0;">
              ${name}
              ${notes ? `<div style="font-size: 10px; font-style: italic; color: #333; margin-top: 2px;">Note: ${notes}</div>` : ''}
            </td>
          </tr>
        `;
      })
      .join('');
  } else {
    itemsHtml = `<tr><td colspan="2" style="padding: 6px 0;">No items listed</td></tr>`;
  }

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>KOT #${kotNum}</title>
  <style>
    @page {
      size: ${paperWidth} auto;
      margin: 0;
    }
    @media print {
      body {
        width: ${contentWidth};
        margin: 0 auto;
        padding: 3mm 1mm;
      }
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    body {
      font-family: 'Courier New', Courier, monospace, sans-serif;
      font-size: ${is58 ? '11px' : '13px'};
      line-height: 1.3;
      color: #000000;
      background: #ffffff;
      width: ${contentWidth};
      margin: 0 auto;
      padding: 4mm 2mm 15mm 2mm;
      -webkit-print-color-adjust: exact;
    }
    .text-center { text-align: center; }
    .text-right { text-align: right; }
    .bold { font-weight: bold; }
    .kot-badge {
      display: block;
      border: 2px solid #000;
      text-align: center;
      padding: 3px 0;
      font-size: ${is58 ? '13px' : '15px'};
      font-weight: 900;
      letter-spacing: 1px;
      margin-bottom: 4px;
    }
    .table-banner {
      border: 2px solid #000;
      background: #f0f0f0;
      text-align: center;
      padding: 6px 0;
      margin: 4px 0;
    }
    .table-title {
      font-size: ${is58 ? '18px' : '22px'};
      font-weight: 900;
      letter-spacing: 1px;
    }
    .meta-row {
      display: flex;
      justify-content: space-between;
      font-size: 10px;
      margin: 2px 0;
    }
    .dashed-divider {
      border-top: 1px dashed #000;
      margin: 6px 0;
    }
    .double-divider {
      border-top: 2px solid #000;
      margin: 6px 0;
    }
    .items-table {
      width: 100%;
      border-collapse: collapse;
      margin: 6px 0;
    }
    .footer-kot {
      text-align: center;
      margin-top: 8px;
      font-size: 9px;
      font-weight: bold;
    }
  </style>
</head>
<body>
  <div class="kot-badge">${escapeHtml(translateText('KITCHEN ORDER TICKET (KOT)'))}</div>
  <div class="text-center bold" style="font-size: 11px;">${cafeName.toUpperCase()}</div>

  <div class="table-banner">
    <div class="table-title">${tableDisplay}</div>
    <div style="font-size: 10px; font-weight: bold; margin-top: 2px;">${escapeHtml(translateText(orderType))}</div>
  </div>

  <div class="meta-row">
    <span>${escapeHtml(translateText('KOT #'))}: <span class="bold">${kotNum}</span></span>
    <span>${formattedTime}</span>
  </div>
  <div class="meta-row">
    <span>${escapeHtml(translateText('Order'))}: #${escapeHtml(String(kot.orderNumber || kot.orderId || ''))}</span>
    <span>${formattedDate}</span>
  </div>
  ${
    kot.customerName
      ? `<div class="meta-row"><span>${escapeHtml(translateText('Guest'))}: ${escapeHtml(kot.customerName)}</span></div>`
      : ''
  }

  <div class="double-divider"></div>

  <table class="items-table">
    <thead>
      <tr style="border-bottom: 2px solid #000;">
        <th class="text-left" style="font-size: 11px; padding-bottom: 3px;">${escapeHtml(translateText('QTY'))}</th>
        <th class="text-left" style="font-size: 11px; padding-bottom: 3px;">${escapeHtml(translateText('ITEM DESCRIPTION'))}</th>
      </tr>
    </thead>
    <tbody>
      ${itemsHtml}
    </tbody>
  </table>

  <div class="double-divider"></div>

  <div style="display: flex; justify-content: space-between; font-weight: 900; font-size: ${is58 ? '11px' : '13px'};">
    <span>${escapeHtml(translateText('TOTAL ITEMS'))}: ${kot.items?.length || 0}</span>
    <span>${escapeHtml(translateText('TOTAL QTY'))}: ${totalQty}</span>
  </div>

  ${
    kot.specialInstructions
      ? `<div class="dashed-divider"></div>
         <div style="font-size: 10px; font-weight: bold;">${escapeHtml(translateText('Special Instructions'))}:</div>
         <div style="font-size: 10px; font-style: italic;">${escapeHtml(kot.specialInstructions)}</div>`
      : ''
  }

  <div class="footer-kot">
    <div class="dashed-divider"></div>
    <div>-- KITCHEN DISPATCH --</div>
  </div>
</body>
</html>`;
}

/**
 * Generate a Bluetooth printer test slip HTML
 */
export function generateTestSlipThermalHtml(
  printerName: string,
  paperWidth: PaperWidth = '80mm',
  settings?: CafeSettingsConfig | null
): string {
  const is58 = paperWidth === '58mm';
  const cafeName = escapeHtml(settings?.restaurantName || 'AJALKAR CAFE');
  const now = new Date();
  const contentWidth = is58 ? '48mm' : '72mm';

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Printer Test Slip</title>
  <style>
    @page { size: ${paperWidth} auto; margin: 0; }
    body {
      font-family: 'Courier New', Courier, monospace;
      font-size: ${is58 ? '10px' : '12px'};
      width: ${contentWidth};
      margin: 0 auto;
      padding: 4mm 2mm 15mm 2mm;
      color: #000;
    }
    .text-center { text-align: center; }
    .bold { font-weight: bold; }
    .divider { border-top: 1px dashed #000; margin: 6px 0; }
    .double { border-top: 2px solid #000; margin: 6px 0; }
  </style>
</head>
<body>
  <div class="text-center bold" style="font-size: 14px;">${cafeName.toUpperCase()}</div>
  <div class="text-center bold" style="font-size: 11px;">BLUETOOTH PRINTER TEST SLIP</div>
  <div class="double"></div>
  <div>Status: <span class="bold">CONNECTED [OK]</span></div>
  <div>Printer: <span class="bold">${escapeHtml(printerName)}</span></div>
  <div>Paper Width: <span class="bold">${paperWidth}</span></div>
  <div>Date: ${now.toLocaleDateString()}</div>
  <div>Time: ${now.toLocaleTimeString()}</div>
  <div class="divider"></div>
  <div class="text-center bold">Thermal Head OK</div>
  <div class="text-center">Character Set: ESC/POS Thermal OK</div>
  <div class="text-center" style="font-size: 8px; margin-top: 4px;">0123456789 ABCDEFGHIJKLMNOPQRSTUVWXYZ</div>
  <div class="double"></div>
  <div class="text-center bold" style="font-size: 9px;">AJALKAR CAFE POS SYSTEM</div>
</body>
</html>`;
}
