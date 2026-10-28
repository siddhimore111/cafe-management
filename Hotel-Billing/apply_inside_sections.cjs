const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'src', 'cafe', 'PurchaseDashboard.tsx');
let content = fs.readFileSync(filePath, 'utf8');

// 1. Update React imports to include useRef
content = content.replace(
  "import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';",
  "import { useCallback, useEffect, useMemo, useState, useRef, type FormEvent, type ReactNode } from 'react';"
);

// 2. Add Camera to Lucide imports
content = content.replace(
  "  Bell,\n",
  "  Bell,\n  Camera,\n"
);

// 3. Update OrderDraft type to include supplierPhone, status, photoUrl
const oldOrderDraftType = `type OrderDraft = {
  id?: number;
  poNumber: string;
  supplier: string;
  orderDate: string;
  expectedDelivery: string;
  notes: string;
  items: CafePurchaseOrderItem[];
};`;

const newOrderDraftType = `type OrderDraft = {
  id?: number;
  poNumber: string;
  supplier: string;
  supplierPhone?: string;
  orderDate: string;
  expectedDelivery: string;
  status?: string;
  notes: string;
  items: CafePurchaseOrderItem[];
  photoUrl?: string;
};`;

if (content.includes(oldOrderDraftType)) {
  content = content.replace(oldOrderDraftType, newOrderDraftType);
}

// 4. Update orderToDraft helper to copy status and supplierPhone
const oldOrderToDraft = `function orderToDraft(order: CafePurchaseOrder): OrderDraft {
  return {
    id: order.id,
    poNumber: order.poNumber,
    supplier: order.supplier,
    orderDate: order.orderDate || today(),
    expectedDelivery: order.expectedDelivery || '',
    notes: order.notes || '',
    items: Array.isArray(order.items) ? order.items.map((item) => ({ ...item })) : [],
  };
}`;

const newOrderToDraft = `function orderToDraft(order: CafePurchaseOrder): OrderDraft {
  return {
    id: order.id,
    poNumber: order.poNumber,
    supplier: order.supplier,
    supplierPhone: '',
    orderDate: order.orderDate || today(),
    expectedDelivery: order.expectedDelivery || '',
    status: order.status || 'ORDERED',
    notes: order.notes || '',
    items: Array.isArray(order.items) ? order.items.map((item) => ({ ...item })) : [],
  };
}`;

if (content.includes(oldOrderToDraft)) {
  content = content.replace(oldOrderToDraft, newOrderToDraft);
}

// 5. Update openOrderDraft to set supplierPhone and default status
const oldOpenOrderDraft = `  const openOrderDraft = (supplierName: string) => {
    setOrderDraft({
      poNumber: \`PO-\${Date.now()}\`,
      supplier: supplierName,
      orderDate: today(),
      expectedDelivery: '',
      notes: '',
      items: [{ id: Date.now(), name: '', unit: 'kg', qty: 1, rate: 0, tax: 0, discount: 0, amount: 0 }],
    });
    setActiveTab('orders');
  };`;

const newOpenOrderDraft = `  const openOrderDraft = (supplierName: string) => {
    const supp = suppliers.find((s) => s.name === supplierName);
    setOrderDraft({
      poNumber: \`PO-\${Date.now()}\`,
      supplier: supplierName,
      supplierPhone: supp?.phone || '',
      orderDate: today(),
      expectedDelivery: '',
      status: 'ORDERED',
      notes: '',
      items: [{ id: Date.now(), name: '', unit: 'kg', qty: 1, rate: 0, tax: 5, discount: 0, amount: 0 }],
    });
  };`;

if (content.includes(oldOpenOrderDraft)) {
  content = content.replace(oldOpenOrderDraft, newOpenOrderDraft);
}

// 6. Add photoInputRef in component body
const stateAnchor = `  const [orderDraft, setOrderDraft] = useState<OrderDraft | null>(null);`;
const newState = `  const [orderDraft, setOrderDraft] = useState<OrderDraft | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);`;

if (content.includes(stateAnchor) && !content.includes('photoInputRef')) {
  content = content.replace(stateAnchor, newState);
}

// 7. Update persistOrder to take status into account
content = content.replace(
  "status: orderDraft.id ? orders.find((order) => order.id === orderDraft.id)?.status || 'Pending' : 'Pending',",
  "status: orderDraft.status || (orderDraft.id ? orders.find((order) => order.id === orderDraft.id)?.status || 'ORDERED' : 'ORDERED'),"
);

// Write intermediate file to check
fs.writeFileSync(filePath, content, 'utf8');
console.log('Step 1 applied successfully!');
