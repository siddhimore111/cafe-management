import React from 'react';
import {
  Building2,
  Percent,
  CreditCard,
  ReceiptIndianRupee,
  Printer,
  Grid,
  ShoppingBag,
  Sliders,
  Globe,
  Shield,
  Sparkles,
} from 'lucide-react';

export type SettingsTab =
  | 'business'
  | 'tax'
  | 'payments'
  | 'receipt'
  | 'printer'
  | 'tables'
  | 'pos'
  | 'orders'
  | 'language'
  | 'account'
  | 'plans';

export interface IndianState {
  name: string;
  code: string;
}

export const INDIAN_STATES: IndianState[] = [
  { name: 'Andhra Pradesh', code: '37' },
  { name: 'Arunachal Pradesh', code: '12' },
  { name: 'Assam', code: '18' },
  { name: 'Bihar', code: '10' },
  { name: 'Chhattisgarh', code: '22' },
  { name: 'Goa', code: '30' },
  { name: 'Gujarat', code: '24' },
  { name: 'Haryana', code: '06' },
  { name: 'Himachal Pradesh', code: '02' },
  { name: 'Jharkhand', code: '20' },
  { name: 'Karnataka', code: '29' },
  { name: 'Kerala', code: '32' },
  { name: 'Madhya Pradesh', code: '23' },
  { name: 'Maharashtra', code: '27' },
  { name: 'Manipur', code: '14' },
  { name: 'Meghalaya', code: '17' },
  { name: 'Mizoram', code: '15' },
  { name: 'Nagaland', code: '13' },
  { name: 'Odisha', code: '21' },
  { name: 'Punjab', code: '03' },
  { name: 'Rajasthan', code: '08' },
  { name: 'Sikkim', code: '11' },
  { name: 'Tamil Nadu', code: '33' },
  { name: 'Telangana', code: '36' },
  { name: 'Tripura', code: '16' },
  { name: 'Uttar Pradesh', code: '09' },
  { name: 'Uttarakhand', code: '05' },
  { name: 'West Bengal', code: '19' },
  { name: 'Andaman and Nicobar Islands', code: '35' },
  { name: 'Chandigarh', code: '04' },
  { name: 'Dadra & Nagar Haveli and Daman & Diu', code: '26' },
  { name: 'Delhi', code: '07' },
  { name: 'Ladakh', code: '38' },
  { name: 'Lakshadweep', code: '31' },
  { name: 'Puducherry', code: '34' },
];

export interface SettingsNavGroup {
  groupName: string;
  items: Array<{
    id: SettingsTab;
    label: string;
    icon: React.ReactNode;
    badge?: string;
  }>;
}

export const getCategorizedTabItems = (t: any, tr?: (text: string) => string): SettingsNavGroup[] => [
  {
    groupName: tr ? tr('Store Profile & Identity') : 'Store Profile & Identity',
    items: [
      { id: 'business', label: t.tabBusiness || 'Business Profile', icon: React.createElement(Building2, { size: 15 }) },
      { id: 'plans', label: t.tabPlans || (tr ? tr('Upgrade Plan & Subscription') : 'Upgrade Plan & Subscription'), icon: React.createElement(Sparkles, { size: 15 }), badge: 'PRO' },
      { id: 'language', label: t.tabLanguage || 'Language & Regional', icon: React.createElement(Globe, { size: 15 }) },
    ],
  },
  {
    groupName: tr ? tr('Billing & Compliance') : 'Billing & Compliance',
    items: [
      { id: 'tax', label: t.tabTax || 'Tax & GST Schemes', icon: React.createElement(Percent, { size: 15 }) },
      { id: 'payments', label: t.tabPayments || 'Payment Gateways & Modes', icon: React.createElement(CreditCard, { size: 15 }) },
      { id: 'receipt', label: t.tabReceipt || 'Receipt & Bill Design', icon: React.createElement(ReceiptIndianRupee, { size: 15 }), badge: 'Live' },
    ],
  },
  {
    groupName: tr ? tr('Operations & Hardware') : 'Operations & Hardware',
    items: [
      { id: 'printer', label: t.tabPrinter || 'Hardware & Thermal Printer', icon: React.createElement(Printer, { size: 15 }) },
      { id: 'tables', label: t.tabTables || 'Tables & Floor Layout', icon: React.createElement(Grid, { size: 15 }) },
      { id: 'pos', label: t.tabPos || 'POS Preferences', icon: React.createElement(ShoppingBag, { size: 15 }) },
      { id: 'orders', label: t.tabOrders || 'Orders & Kitchen KOT', icon: React.createElement(Sliders, { size: 15 }) },
      { id: 'account', label: t.tabAccount || 'Security & Data Reset', icon: React.createElement(Shield, { size: 15 }) },
    ],
  },
];
