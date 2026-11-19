import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { cafeService } from '../services/cafeService';
import { CafeMenuItem, CafeOrder, CafeTable, CafeKOT, CafeSettingsConfig, CafeBill, CafePayment } from '../types';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { useTenant } from '../hooks/useTenant';
import { Modal } from '../common/Modal';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  Send,
  ReceiptIndianRupee,
  ShoppingBag,
  Sparkles,
  SlidersHorizontal,
  RefreshCw,
  AlertCircle,
  Banknote,
  QrCode,
  CreditCard,
  Wallet,
  Tag,
  Check,
  Printer,
  Zap,
  X,
  Percent,
  Building2,
  FileText,
  ArrowRight,
  ArrowLeft,
  ChevronDown,
  UtensilsCrossed,
  Flame,
  ChefHat,
  Share2,
} from 'lucide-react';
import { shareBillReceiptPdf } from './sharePdf';
import { ItemCustomizationModal } from './ItemCustomizationModal';
import { getItemCustomizations, SelectedCustomization } from './customizationConfig';
import { useCafeLanguage } from './useCafeLanguage';
import { translateDbText } from './dbTranslate';
import { printBillHardware, printKotHardware } from '../services/hardwarePrintService';
import { bluetoothPrinterService } from '../services/bluetoothPrinterService';
import { printBillViaBluetooth, printKotViaBluetooth } from '../services/bluetoothPrintSlipService';
import './LivePOS.css';

interface CartItem {
  id: string;
  item: CafeMenuItem;
  quantity: number;
  unitPrice: number;
  customizations?: SelectedCustomization[];
  notes?: string;
}

const money = (n: number) => `₹${Number(n || 0).toFixed(2)}`;

// Zero-dependency Web Audio synthesizer for tactile POS feedback
const playAudioFeedback = (type: 'add' | 'remove' | 'settle' | 'kot') => {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'add') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.07);
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.07);
      osc.start();
      osc.stop(ctx.currentTime + 0.07);
    } else if (type === 'settle') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, ctx.currentTime);
      osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.08);
      osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.16);
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    } else if (type === 'kot') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(660, ctx.currentTime + 0.1);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);
      osc.start();
      osc.stop(ctx.currentTime + 0.1);
    }
  } catch {
    // Non-blocking fallback
  }
};

const FoodTypeIndicator: React.FC<{ isVeg?: boolean }> = ({ isVeg }) => {
  const isV = isVeg ?? true;
  return (
    <div
      style={{
        width: 13,
        height: 13,
        borderRadius: 2,
        background: '#FFFFFF',
        border: `1.5px solid ${isV ? '#16A34A' : '#DC2626'}`,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        boxShadow: '0 1px 2px rgba(0,0,0,0.06)',
      }}
      title={isV ? 'Vegetarian' : 'Non-Vegetarian'}
    >
      <div
        style={{
          width: 5,
          height: 5,
          borderRadius: '50%',
          background: isV ? '#16A34A' : '#DC2626',
        }}
      />
    </div>
  );
};

const CATEGORY_FALLBACK_IMAGES: Record<string, string> = {
  'Hot Coffee': 'https://images.unsplash.com/photo-1577968897966-3d4325b36b61?w=500&q=80',
  'Cold Coffee': 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=500&q=80',
  'Coffee': 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=500&q=80',
  'Tea': 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=500&q=80',
  'Sides': 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=500&q=80',
  'Sandwich': 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=500&q=80',
  'Bakery': 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=500&q=80',
  'Desserts': 'https://images.unsplash.com/photo-1564355808539-22fda35bed7e?w=500&q=80',
  'Pizza': 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=500&q=80',
  'Main Course': 'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?w=500&q=80',
  'Beverage': 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=500&q=80',
};

// Item-name-level image mapping — keys are lowercase; matched via .includes()
// Ordered from most-specific to least-specific within each category
const ITEM_NAME_IMAGES: [string, string][] = [
  // ── Hot Coffee ──────────────────────────────────────────────
  ['south indian coffee',  'https://images.unsplash.com/photo-1610889556528-9a770e32642f?w=500&q=80'],
  ['filter coffee',        'https://images.unsplash.com/photo-1595981234058-a9302fb97229?w=500&q=80'],
  ['caramel latte',        'https://images.unsplash.com/photo-1599398054066-846f28917ce0?w=500&q=80'],
  ['vanilla latte',        'https://images.unsplash.com/photo-1572442388796-11668a67e53d?w=500&q=80'],
  ['hazelnut coffee',      'https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=500&q=80'],
  ['irish coffee',         'https://images.unsplash.com/photo-1534687941688-651ccaafbff8?w=500&q=80'],
  ['hot chocolate',        'https://images.unsplash.com/photo-1542990253-0d0f5be5f0ed?w=500&q=80'],
  ['cappuccino',           'https://images.unsplash.com/photo-1572442388796-11668a67e53d?w=500&q=80'],
  ['americano',            'https://images.unsplash.com/photo-1551030173-122aabc4489c?w=500&q=80'],
  ['espresso',             'https://images.unsplash.com/photo-1510707577719-ae7c14805e3a?w=500&q=80'],
  ['macchiato',            'https://images.unsplash.com/photo-1485808191679-5f86510681a2?w=500&q=80'],
  ['mocha',                'https://images.unsplash.com/photo-1578314675249-a6910f80cc4e?w=500&q=80'],
  ['latte',                'https://images.unsplash.com/photo-1570968915860-54d5c301fa9f?w=500&q=80'],
  ['black coffee',         'https://images.unsplash.com/photo-1494314671902-399b18174975?w=500&q=80'],

  // ── Cold Coffee ─────────────────────────────────────────────
  ['cold brew',            'https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?w=500&q=80'],
  ['iced cappuccino',      'https://images.unsplash.com/photo-1553909489-ec8e68e5c9be?w=500&q=80'],
  ['iced americano',       'https://images.unsplash.com/photo-1517701604599-bb29b565090c?w=500&q=80'],
  ['iced mocha',           'https://images.unsplash.com/photo-1592318951566-30f1f7e69e44?w=500&q=80'],
  ['iced latte',           'https://images.unsplash.com/photo-1517701604599-bb29b565090c?w=500&q=80'],
  ['coffee shake',         'https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=500&q=80'],
  ['cold coffee',          'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=500&q=80'],
  ['frappe',               'https://images.unsplash.com/photo-1620360289812-0ab191bbd22e?w=500&q=80'],
  ['affogato',             'https://images.unsplash.com/photo-1594631252845-29fc4cc8cde9?w=500&q=80'],

  // ── Tea ─────────────────────────────────────────────────────
  ['kashmiri kahwa',       'https://images.unsplash.com/photo-1571934811356-5cc061b6821f?w=500&q=80'],
  ['masala chai',          'https://images.unsplash.com/photo-1563639234920-3c4eea0d0be4?w=500&q=80'],
  ['chamomile tea',        'https://images.unsplash.com/photo-1576092768241-dec231879fc3?w=500&q=80'],
  ['peppermint tea',       'https://images.unsplash.com/photo-1587118029776-77cf010e34c0?w=500&q=80'],
  ['matcha latte',         'https://images.unsplash.com/photo-1515823064-d6e0c04616a7?w=500&q=80'],
  ['green tea',            'https://images.unsplash.com/photo-1556881286-fc6915169721?w=500&q=80'],
  ['lemon tea',            'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=500&q=80'],
  ['ginger tea',           'https://images.unsplash.com/photo-1585600736861-ac1b4f946d80?w=500&q=80'],
  ['herbal tea',           'https://images.unsplash.com/photo-1597318181409-cf64d0b5d8a2?w=500&q=80'],
  ['iced tea',             'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=500&q=80'],
  ['black tea',            'https://images.unsplash.com/photo-1594631252845-29fc4cc8cde9?w=500&q=80'],
  ['chai',                 'https://images.unsplash.com/photo-1563639234920-3c4eea0d0be4?w=500&q=80'],
  ['tea',                  'https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=500&q=80'],

  // ── Beverages / Drinks ──────────────────────────────────────
  ['fresh lime soda',      'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=500&q=80'],
  ['mango lassi',          'https://images.unsplash.com/photo-1527661591475-527312dd65f5?w=500&q=80'],
  ['strawberry shake',     'https://images.unsplash.com/photo-1579954115545-a95591f28bfc?w=500&q=80'],
  ['chocolate shake',      'https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=500&q=80'],
  ['sugarcane juice',      'https://images.unsplash.com/photo-1625865797095-25deef973afe?w=500&q=80'],
  ['watermelon juice',     'https://images.unsplash.com/photo-1534353473418-4cfa6c56fd38?w=500&q=80'],
  ['orange juice',         'https://images.unsplash.com/photo-1621506289937-a8e4df240d0b?w=500&q=80'],
  ['fresh juice',          'https://images.unsplash.com/photo-1600271886742-f049cd451bba?w=500&q=80'],
  ['coconut water',        'https://images.unsplash.com/photo-1536657464919-892534f60d6e?w=500&q=80'],
  ['virgin mojito',        'https://images.unsplash.com/photo-1546171753-97d7676e4602?w=500&q=80'],
  ['badam milk',           'https://images.unsplash.com/photo-1626078436829-8dc4aba81be3?w=500&q=80'],
  ['aam panna',            'https://images.unsplash.com/photo-1546173159-315724a31696?w=500&q=80'],
  ['buttermilk',           'https://images.unsplash.com/photo-1587049352851-8d4e89133924?w=500&q=80'],
  ['thandai',              'https://images.unsplash.com/photo-1626200925544-8b16f1bf1f4a?w=500&q=80'],
  ['jaljeera',             'https://images.unsplash.com/photo-1573865526739-10659fec78a5?w=500&q=80'],
  ['milkshake',            'https://images.unsplash.com/photo-1568901839119-631418a3910d?w=500&q=80'],
  ['smoothie',             'https://images.unsplash.com/photo-1505252585461-04db1eb84625?w=500&q=80'],
  ['lemonade',             'https://images.unsplash.com/photo-1621263764928-df1444c5e859?w=500&q=80'],
  ['mojito',               'https://images.unsplash.com/photo-1551538827-9c037cb4f32a?w=500&q=80'],
  ['lassi',                'https://images.unsplash.com/photo-1587049352851-8d4e89133924?w=500&q=80'],
  ['chaas',                'https://images.unsplash.com/photo-1587049352851-8d4e89133924?w=500&q=80'],
  ['juice',                'https://images.unsplash.com/photo-1600271886742-f049cd451bba?w=500&q=80'],
  ['shake',                'https://images.unsplash.com/photo-1568901839119-631418a3910d?w=500&q=80'],
  ['soda',                 'https://images.unsplash.com/photo-1527960471264-932f39eb5846?w=500&q=80'],

  // ── Sandwich ────────────────────────────────────────────────
  ['bombay sandwich',      'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=500&q=80'],
  ['club sandwich',        'https://images.unsplash.com/photo-1567234669003-dce7a7a88821?w=500&q=80'],
  ['grilled sandwich',     'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=500&q=80'],
  ['paneer sandwich',      'https://images.unsplash.com/photo-1521390188846-e2a3a97453a0?w=500&q=80'],
  ['cheese sandwich',      'https://images.unsplash.com/photo-1475090169767-40ed8d18f67d?w=500&q=80'],
  ['chicken sandwich',     'https://images.unsplash.com/photo-1553909489-cd47e0907980?w=500&q=80'],
  ['veg sandwich',         'https://images.unsplash.com/photo-1554433607-66b5efe9d304?w=500&q=80'],
  ['sandwich',             'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=500&q=80'],

  // ── Burger ──────────────────────────────────────────────────
  ['aloo tikki burger',    'https://images.unsplash.com/photo-1572802419224-296b0aeee0d9?w=500&q=80'],
  ['chicken burger',       'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&q=80'],
  ['cheese burger',        'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&q=80'],
  ['paneer burger',        'https://images.unsplash.com/photo-1572802419224-296b0aeee0d9?w=500&q=80'],
  ['veg burger',           'https://images.unsplash.com/photo-1525059696034-4967a8e1dca2?w=500&q=80'],
  ['burger',               'https://images.unsplash.com/photo-1550547660-d9450f859349?w=500&q=80'],

  // ── Pizza ───────────────────────────────────────────────────
  ['margherita',           'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=500&q=80'],
  ['pepperoni',            'https://images.unsplash.com/photo-1628840042765-356cda07504e?w=500&q=80'],
  ['farmhouse',            'https://images.unsplash.com/photo-1593560708920-61dd98c46a4e?w=500&q=80'],
  ['paneer pizza',         'https://images.unsplash.com/photo-1593560708920-61dd98c46a4e?w=500&q=80'],
  ['cheese pizza',         'https://images.unsplash.com/photo-1571407970349-bc81e7e96d47?w=500&q=80'],
  ['veggie pizza',         'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=500&q=80'],
  ['pizza',                'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=500&q=80'],

  // ── Indian Main Course ──────────────────────────────────────
  ['paneer butter masala', 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=500&q=80'],
  ['butter chicken',       'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=500&q=80'],
  ['chicken curry',        'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=500&q=80'],
  ['palak paneer',         'https://images.unsplash.com/photo-1645177628172-a94c1f96e6db?w=500&q=80'],
  ['kadai paneer',         'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=500&q=80'],
  ['malai kofta',          'https://images.unsplash.com/photo-1574484284002-952d92456975?w=500&q=80'],
  ['dal makhani',          'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=500&q=80'],
  ['chole',                'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=500&q=80'],
  ['rajma',                'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=500&q=80'],
  ['biryani',              'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=500&q=80'],
  ['pulao',                'https://images.unsplash.com/photo-1596097635121-14b63a7a0c19?w=500&q=80'],
  ['fried rice',           'https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=500&q=80'],
  ['jeera rice',           'https://images.unsplash.com/photo-1596097635121-14b63a7a0c19?w=500&q=80'],
  ['noodles',              'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=500&q=80'],
  ['paratha',              'https://images.unsplash.com/photo-1626074353765-517a681e40be?w=500&q=80'],
  ['naan',                 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=500&q=80'],
  ['roti',                 'https://images.unsplash.com/photo-1626074353765-517a681e40be?w=500&q=80'],
  ['dosa',                 'https://images.unsplash.com/photo-1668236543090-82eb5eadfeec?w=500&q=80'],
  ['idli',                 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=500&q=80'],
  ['vada',                 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=500&q=80'],
  ['upma',                 'https://images.unsplash.com/photo-1630383249896-424e482df921?w=500&q=80'],
  ['poha',                 'https://images.unsplash.com/photo-1613292443284-8d10ef9383fe?w=500&q=80'],
  ['thali',                'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=500&q=80'],
  ['paneer',               'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=500&q=80'],
  ['dal',                  'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=500&q=80'],
  ['curry',                'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=500&q=80'],
  ['rice',                 'https://images.unsplash.com/photo-1596097635121-14b63a7a0c19?w=500&q=80'],

  // ── Rice & Noodle Specials ──────────────────────────────────
  ['hakka noodles',        'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=500&q=80'],
  ['schezwan noodles',     'https://images.unsplash.com/photo-1585032226651-759b368d7246?w=500&q=80'],
  ['chow mein',            'https://images.unsplash.com/photo-1585032226651-759b368d7246?w=500&q=80'],

  // ── Wraps & Rolls ──────────────────────────────────────────
  ['kathi roll',           'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=500&q=80'],
  ['shawarma',             'https://images.unsplash.com/photo-1529006557810-274b9b2fc783?w=500&q=80'],
  ['burrito',              'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=500&q=80'],
  ['frankie',              'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=500&q=80'],
  ['wrap',                 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=500&q=80'],
  ['roll',                 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=500&q=80'],

  // ── Snacks / Sides ─────────────────────────────────────────
  ['french fries',         'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=500&q=80'],
  ['garlic bread',         'https://images.unsplash.com/photo-1619535860434-ba1d8fa12536?w=500&q=80'],
  ['spring roll',          'https://images.unsplash.com/photo-1548507200-e4f1e8307b5d?w=500&q=80'],
  ['pav bhaji',            'https://images.unsplash.com/photo-1626132647523-66f5bf380027?w=500&q=80'],
  ['vada pav',             'https://images.unsplash.com/photo-1606491956689-2ea866880049?w=500&q=80'],
  ['pani puri',            'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=500&q=80'],
  ['bhel puri',            'https://images.unsplash.com/photo-1606491956689-2ea866880049?w=500&q=80'],
  ['sev puri',             'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=500&q=80'],
  ['aloo tikki',           'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=500&q=80'],
  ['bruschetta',           'https://images.unsplash.com/photo-1572695157366-5e585ab2b69f?w=500&q=80'],
  ['tandoori',             'https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?w=500&q=80'],
  ['samosa',               'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=500&q=80'],
  ['pakora',               'https://images.unsplash.com/photo-1626132647523-66f5bf380027?w=500&q=80'],
  ['bhajia',               'https://images.unsplash.com/photo-1626132647523-66f5bf380027?w=500&q=80'],
  ['cutlet',               'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=500&q=80'],
  ['kebab',                'https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?w=500&q=80'],
  ['momos',                'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?w=500&q=80'],
  ['nachos',               'https://images.unsplash.com/photo-1513456852971-30c0b8199d4d?w=500&q=80'],
  ['pasta',                'https://images.unsplash.com/photo-1563379926898-05f4575a45d8?w=500&q=80'],
  ['maggi',                'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=500&q=80'],
  ['chaat',                'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=500&q=80'],
  ['fries',                'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=500&q=80'],

  // ── Bakery & Desserts ───────────────────────────────────────
  ['gulab jamun',          'https://images.unsplash.com/photo-1666190053674-8e5a7e5e1f36?w=500&q=80'],
  ['french toast',         'https://images.unsplash.com/photo-1484723091739-30a097e8f929?w=500&q=80'],
  ['ice cream',            'https://images.unsplash.com/photo-1497034825429-c343d7c6a68f?w=500&q=80'],
  ['cheesecake',           'https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=500&q=80'],
  ['croissant',            'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=500&q=80'],
  ['rasgulla',             'https://images.unsplash.com/photo-1645177628172-a94c1f96e6db?w=500&q=80'],
  ['tiramisu',             'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?w=500&q=80'],
  ['brownie',              'https://images.unsplash.com/photo-1564355808539-22fda35bed7e?w=500&q=80'],
  ['pancake',              'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=500&q=80'],
  ['cupcake',              'https://images.unsplash.com/photo-1587668178277-295251f900ce?w=500&q=80'],
  ['muffin',               'https://images.unsplash.com/photo-1607958996333-41aef7caefaa?w=500&q=80'],
  ['cookie',               'https://images.unsplash.com/photo-1558961363-fa8fdf82db35?w=500&q=80'],
  ['pastry',               'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=500&q=80'],
  ['donut',                'https://images.unsplash.com/photo-1551024601-bec78aea704b?w=500&q=80'],
  ['waffle',               'https://images.unsplash.com/photo-1562376552-0d160a2f238d?w=500&q=80'],
  ['jalebi',               'https://images.unsplash.com/photo-1666190053674-8e5a7e5e1f36?w=500&q=80'],
  ['kheer',                'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=500&q=80'],
  ['kulfi',                'https://images.unsplash.com/photo-1497034825429-c343d7c6a68f?w=500&q=80'],
  ['halwa',                'https://images.unsplash.com/photo-1666190053674-8e5a7e5e1f36?w=500&q=80'],
  ['ladoo',                'https://images.unsplash.com/photo-1666190053674-8e5a7e5e1f36?w=500&q=80'],
  ['barfi',                'https://images.unsplash.com/photo-1666190053674-8e5a7e5e1f36?w=500&q=80'],
  ['cake',                 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=500&q=80'],

  // ── Breakfast ───────────────────────────────────────────────
  ['scrambled eggs',       'https://images.unsplash.com/photo-1525351484163-7529414344d8?w=500&q=80'],
  ['omelette',             'https://images.unsplash.com/photo-1525351484163-7529414344d8?w=500&q=80'],
  ['toast',                'https://images.unsplash.com/photo-1484723091739-30a097e8f929?w=500&q=80'],
  ['cereal',               'https://images.unsplash.com/photo-1517456793572-1d8efd6dc135?w=500&q=80'],
  ['oats',                 'https://images.unsplash.com/photo-1517456793572-1d8efd6dc135?w=500&q=80'],
];

const getItemImage = (item: { image?: string; categoryName: string; itemName?: string }) => {
  if (item.image && item.image.trim()) return item.image;

  // Try matching item name keywords (most-specific first)
  if (item.itemName) {
    const lowerName = item.itemName.toLowerCase();
    for (const [keyword, url] of ITEM_NAME_IMAGES) {
      if (lowerName.includes(keyword)) return url;
    }
  }

  return CATEGORY_FALLBACK_IMAGES[item.categoryName] || 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=500&q=80';
};

export const LivePOS: React.FC = () => {
  const businessId = useTenant();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { language, t: dict } = useCafeLanguage();
  const { user, selectedBranchId } = useAuth();
  const effectiveBranchId = useMemo(() => {
    if (selectedBranchId != null) return Number(selectedBranchId);
    if (user?.branchId != null) return Number(user.branchId);
    return 1;
  }, [user?.branchId, selectedBranchId]);

  const [menu, setMenu] = useState<CafeMenuItem[]>([]);
  const [tables, setTables] = useState<CafeTable[]>([]);
  const [orders, setOrders] = useState<CafeOrder[]>([]);
  const [kots, setKots] = useState<CafeKOT[]>([]);
  const [sidePanelTab, setSidePanelTab] = useState<'cart' | 'kots'>('cart');
  const [selectedKotForPreview, setSelectedKotForPreview] = useState<CafeKOT | null>(null);
  const [isPrintingKotHardware, setIsPrintingKotHardware] = useState<boolean>(false);
  const [settings, setSettings] = useState<CafeSettingsConfig | null>(null);
  const [backendConnected, setBackendConnected] = useState<boolean>(true);
  const [backendError, setBackendError] = useState<string | null>(null);

  const [type, setType] = useState<'DINE_IN' | 'TAKEAWAY' | 'DELIVERY'>('DINE_IN');
  const [tableId, setTableId] = useState<number | ''>('');
  const [isTableDropdownOpen, setIsTableDropdownOpen] = useState(false);
  const tableDropdownRef = useRef<HTMLDivElement>(null);
  const [category, setCategory] = useState<string>('ALL');
  const [query, setQuery] = useState<string>('');
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [notes, setNotes] = useState<string>('');
  const [customizingItem, setCustomizingItem] = useState<CafeMenuItem | null>(null);

  // Delivery / Customer Details
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [deliveryAddress, setDeliveryAddress] = useState<string>('');
  const [customerErrors, setCustomerErrors] = useState<{
    customerName?: string;
    customerPhone?: string;
    deliveryAddress?: string;
  }>({});
  const [settleErrors, setSettleErrors] = useState<{
    tenderedAmount?: string;
    discount?: string;
    transactionRef?: string;
  }>({});

  const [busy, setBusy] = useState<boolean>(false);
  const [lastKot, setLastKot] = useState<CafeKOT | null>(null);

  // Takeaway & Delivery state tracking
  const hasInitializedType = useRef(false);
  const isSubmittingKOT = useRef(false);
  const [activeOrderId, setActiveOrderId] = useState<number | null>(null);

  // Settle Bill Modal & Discount State
  const [isSettleModalOpen, setIsSettleModalOpen] = useState<boolean>(false);
  const [settleBill, setSettleBill] = useState<CafeBill | null>(null);
  const [discountType, setDiscountType] = useState<'PERCENT' | 'FLAT'>('PERCENT');
  const [discountValue, setDiscountValue] = useState<number | ''>('');
  const [discountReason, setDiscountReason] = useState<string>('');
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string>('UPI');
  const [tenderedAmount, setTenderedAmount] = useState<string>('');
  const [transactionRef, setTransactionRef] = useState<string>('');
  const [paymentNotes, setPaymentNotes] = useState<string>('');
  const [isSettling, setIsSettling] = useState<boolean>(false);
  const [autoFreeTable, setAutoFreeTable] = useState<boolean>(true);

  // Official Receipt Modal State
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState<boolean>(false);
  const [settledBill, setSettledBill] = useState<CafeBill | null>(null);
  const [settledPayment, setSettledPayment] = useState<CafePayment | null>(null);

  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const isRefreshingRef = useRef<boolean>(false);
  const isSettlingRef = useRef<boolean>(false);

  // Responsive state matching Settings container behavior
  const [isNarrow, setIsNarrow] = useState<boolean>(() => {
    return typeof window !== 'undefined' ? window.innerWidth < 1024 : false;
  });
  const [isMobile, setIsMobile] = useState<boolean>(() => {
    return typeof window !== 'undefined' ? window.innerWidth < 768 : false;
  });
  const [mobileTab, setMobileTab] = useState<'menu' | 'cart'>('menu');

  // Tactile Micro-Interactions & Slide-over Drawer State
  const [isCartBumping, setIsCartBumping] = useState<boolean>(false);
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState<boolean>(false);
  const [recentlyAddedId, setRecentlyAddedId] = useState<number | string | null>(null);

  const triggerCartBump = (itemId?: number | string) => {
    setIsCartBumping(true);
    if (itemId) {
      setRecentlyAddedId(itemId);
    }
    setTimeout(() => setIsCartBumping(false), 380);
    setTimeout(() => setRecentlyAddedId(null), 1200);
  };

  useEffect(() => {
    const handleResize = () => {
      setIsNarrow(window.innerWidth < 1024);
      setIsMobile(window.innerWidth < 768);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Load Single Source of Truth data from cafeService with high resilience
  const load = async (): Promise<boolean> => {
    try {
      let [m, t, o, s] = await Promise.all([
        cafeService.getMenuItems(businessId),
        cafeService.getTables(businessId, undefined, effectiveBranchId),
        cafeService.getOrders(businessId, undefined, effectiveBranchId),
        cafeService.getSettings(),
      ]);

      if (!Array.isArray(t) || t.length === 0) {
        const fallbackTables = await cafeService.getTables(businessId);
        if (Array.isArray(fallbackTables) && fallbackTables.length > 0) {
          t = fallbackTables;
        }
      }

      if (Array.isArray(m) && m.length > 0) setMenu(m);
      if (Array.isArray(t) && t.length > 0) setTables(t);
      if (Array.isArray(o)) setOrders(o);
      if (s) setSettings(s);
      setBackendConnected(true);
      setBackendError(null);

      const urlTable = searchParams.get('table');
      const urlType = searchParams.get('type');

      // Only initialize type from URL/defaults on first mount to avoid overriding active user mode
      if (!hasInitializedType.current) {
        if (urlTable && Array.isArray(t)) {
          const found = t.find(
            (x) => x.id === Number(urlTable) || x.tableNumber.toUpperCase() === urlTable.toUpperCase()
          );
          if (found) {
            setTableId(found.id);
            setType('DINE_IN');
            hasInitializedType.current = true;
          }
        } else if (urlType && ['DINE_IN', 'TAKEAWAY', 'DELIVERY'].includes(urlType.toUpperCase())) {
          setType(urlType.toUpperCase() as 'DINE_IN' | 'TAKEAWAY' | 'DELIVERY');
          hasInitializedType.current = true;
        } else if (s?.defaultOrderType && ['DINE_IN', 'TAKEAWAY', 'DELIVERY'].includes(s.defaultOrderType)) {
          setType(s.defaultOrderType as 'DINE_IN' | 'TAKEAWAY' | 'DELIVERY');
          hasInitializedType.current = true;
        }
      }
      return true;
    } catch (err: any) {
      console.warn('Backend load failed in LivePOS, using cached data:', err);
      setBackendConnected(false);
      setBackendError(err?.message || 'Failed to connect to backend server');
      try {
        const [cachedMenu, cachedTables, cachedOrders, cachedSettings] = await Promise.all([
          cafeService.getMenuItems(businessId).catch(() => []),
          cafeService.getTables(businessId).catch(() => []),
          cafeService.getOrders(businessId).catch(() => []),
          cafeService.getSettings().catch(() => null),
        ]);
        if (cachedMenu.length > 0) setMenu(cachedMenu);
        if (cachedTables.length > 0) setTables(cachedTables);
        if (cachedOrders.length > 0) setOrders(cachedOrders);
        if (cachedSettings) setSettings(cachedSettings);
      } catch {}
      return false;
    }
  };

  const handleRefresh = async () => {
    if (isRefreshing || isRefreshingRef.current) return;
    isRefreshingRef.current = true;
    setIsRefreshing(true);
    try {
      const ok = await load();
      if (ok) {
        showToast('success', 'POS catalog & tables refreshed');
      }
    } catch (err: any) {
      console.error('Failed to refresh POS data', err);
      showToast('error', err?.message || 'Failed to refresh POS data');
    } finally {
      setIsRefreshing(false);
      isRefreshingRef.current = false;
    }
  };

  useEffect(() => {
    load();
    const handleDataUpdate = () => load();
    const handleSettingsUpdate = (e: any) => {
      if (e?.detail) {
        setSettings(e.detail);
      }
      load();
    };

    window.addEventListener('cafe_data_updated', handleDataUpdate);
    window.addEventListener('cafe_settings_updated', handleSettingsUpdate);
    return () => {
      window.removeEventListener('cafe_data_updated', handleDataUpdate);
      window.removeEventListener('cafe_settings_updated', handleSettingsUpdate);
    };
  }, [searchParams]);

  // Categories list
  const categories = useMemo(() => {
    return ['ALL', ...Array.from(new Set(menu.map((i) => i.categoryName))).sort()];
  }, [menu]);

  // Quick-picks top popular bar
  const quickPicks = useMemo(() => {
    return menu.filter((i) => i.available).slice(0, 8);
  }, [menu]);

  // Filtered menu items respecting search query, category, and availability preferences
  const filtered = useMemo(() => {
    return menu.filter((i) => {
      const matchesCategory = category === 'ALL' || i.categoryName === category;
      const matchesQuery = i.itemName.toLowerCase().includes(query.toLowerCase());
      const matchesStock = settings?.hideOutOfStockInPos ? i.available : true;
      return matchesCategory && matchesQuery && matchesStock;
    });
  }, [menu, category, query, settings]);

  const selectedTable = tables.find((t) => t.id === tableId);

  // Close table dropdown when clicked outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (tableDropdownRef.current && !tableDropdownRef.current.contains(event.target as Node)) {
        setIsTableDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Tables for dropdown selector
  const availableTables = useMemo(() => {
    return tables.filter((t) => ['AVAILABLE', 'OCCUPIED', 'BILLING'].includes(t.status));
  }, [tables]);

  const branchOrders = useMemo(() => {
    return orders.filter((o) => {
      const bId = (o as any).branchId != null ? Number((o as any).branchId) : 1;
      return bId === effectiveBranchId || (effectiveBranchId === 1 && (o as any).branchId == null);
    });
  }, [orders, effectiveBranchId]);

  // Active running order (Dine-In checks activeOrderId or table, Takeaway/Delivery checks activeOrderId or open orders)
  const runningOrder = useMemo(() => {
    const isOpen = (o: CafeOrder) => !['COMPLETED', 'CANCELLED', 'PAID'].includes(o.status?.toUpperCase());

    if (type === 'DINE_IN') {
      // 1. Prioritize explicit activeOrderId if present and still open
      if (activeOrderId && activeOrderId > 0) {
        const match = branchOrders.find((o) => o.id === activeOrderId && isOpen(o));
        if (match) return match;
      }

      // 2. Prioritize selected table's currentOrderId if table is OCCUPIED
      if (selectedTable?.currentOrderId) {
        const match = branchOrders.find((o) => o.id === selectedTable.currentOrderId && isOpen(o));
        if (match) return match;
      }

      // 3. Match by tableId or tableNumber in branchOrders
      if (tableId) {
        const match = branchOrders.find(
          (o) =>
            (Number(o.tableId) === Number(tableId) ||
              (selectedTable?.tableNumber && String(o.tableNumber).trim().toUpperCase() === String(selectedTable.tableNumber).trim().toUpperCase())) &&
            isOpen(o)
        );
        if (match) return match;
      }

      // 4. Resilient fallback across all orders (in case branchId was null or mismatched)
      if (activeOrderId && activeOrderId > 0) {
        const match = orders.find((o) => o.id === activeOrderId && isOpen(o));
        if (match) return match;
      }
      if (selectedTable?.currentOrderId) {
        const match = orders.find((o) => o.id === selectedTable.currentOrderId && isOpen(o));
        if (match) return match;
      }
      if (tableId) {
        const match = orders.find(
          (o) =>
            (Number(o.tableId) === Number(tableId) ||
              (selectedTable?.tableNumber && String(o.tableNumber).trim().toUpperCase() === String(selectedTable.tableNumber).trim().toUpperCase())) &&
            isOpen(o)
        );
        if (match) return match;
      }

      return undefined;
    }

    // Takeaway or Delivery
    if (activeOrderId && activeOrderId > 0) {
      const match = branchOrders.find((o) => o.id === activeOrderId && o.orderType === type && isOpen(o))
        || orders.find((o) => o.id === activeOrderId && o.orderType === type && isOpen(o));
      if (match) return match;
    }

    // If user explicitly initiated a fresh order, don't fallback to older open orders
    if (activeOrderId === -1) {
      return undefined;
    }

    // Fallback: look for an existing open order of this type
    return branchOrders.find((o) => !o.tableId && o.orderType === type && isOpen(o))
      || orders.find((o) => !o.tableId && o.orderType === type && isOpen(o));
  }, [branchOrders, orders, activeOrderId, tableId, selectedTable, type]);

  // Sync customer details when reviewing a running order
  useEffect(() => {
    if (runningOrder) {
      if (runningOrder.customerName && !customerName) {
        setCustomerName(runningOrder.customerName);
      }
      if (runningOrder.customerPhone && !customerPhone) {
        setCustomerPhone(runningOrder.customerPhone);
      }
      if (runningOrder.deliveryAddress && !deliveryAddress) {
        setDeliveryAddress(runningOrder.deliveryAddress);
      }
    }
  }, [runningOrder?.id]);

    // Active KOTs relevant to current table or running order
  const activeTableKots = useMemo(() => {
    if (!Array.isArray(kots)) return [];
    if (type === 'DINE_IN' && selectedTable) {
      return kots.filter((k) => {
        const matchesTable =
          k.tableId === selectedTable.id ||
          k.tableNumber === selectedTable.tableNumber ||
          (k.tableNumber && String(k.tableNumber).trim() === String(selectedTable.tableNumber).trim());
        const matchesOrder = runningOrder ? k.orderId === runningOrder.id : false;
        return matchesTable || matchesOrder;
      });
    }

    if (runningOrder) {
      return kots.filter((k) => k.orderId === runningOrder.id);
    }

    return kots;
  }, [kots, selectedTable, runningOrder, type]);

  const totalOpenKots = useMemo(() => {
    if (!Array.isArray(kots)) return 0;
    return kots.filter((k) => !['SERVED', 'CANCELLED', 'DELIVERED'].includes(k.status?.toUpperCase())).length;
  }, [kots]);

  // Item selection: opens customization modal if item has options, else adds directly
  const handleItemSelect = (item: CafeMenuItem) => {
    if (!item.available) {
      showToast('warning', `${item.itemName} is currently Sold Out`);
      return;
    }
    const custs = getItemCustomizations(item);
    if (custs && custs.length > 0) {
      setCustomizingItem(item);
    } else {
      addDirect(item);
    }
  };

  // Add direct with default variant/customization options (or base item)
  const addDirect = (item: CafeMenuItem) => {
    if (!item.available) {
      showToast('warning', `${item.itemName} is currently Sold Out`);
      return;
    }

    const groups = getItemCustomizations(item);
    const defaultCustomizations: SelectedCustomization[] = [];

    // Automatically select default options (first 0-cost option for single select groups)
    groups.forEach((g) => {
      if (g.type === 'single' && g.options.length > 0) {
        const defaultOpt = g.options.find((o) => o.price === 0) || g.options[0];
        if (defaultOpt) {
          defaultCustomizations.push({
            groupId: g.id,
            groupName: g.name,
            optionId: defaultOpt.id,
            optionName: defaultOpt.name,
            price: defaultOpt.price,
          });
        }
      }
    });

    const extraPrice = defaultCustomizations.reduce((acc, c) => acc + c.price, 0);
    const unitPrice = item.price + extraPrice;

    playAudioFeedback('add');
    triggerCartBump(item.id);

    setCart((c) => {
      // Find matching item with same default customizations and no custom notes
      const sameCustomizations = (existing: SelectedCustomization[] = []) => {
        if (existing.length !== defaultCustomizations.length) return false;
        return existing.every((ex) =>
          defaultCustomizations.some((dc) => dc.groupId === ex.groupId && dc.optionId === ex.optionId)
        );
      };

      const found = c.find(
        (x) => x.item.id === item.id && sameCustomizations(x.customizations) && !x.notes
      );

      if (found) {
        return c.map((x) => (x.id === found.id ? { ...x, quantity: x.quantity + 1 } : x));
      }

      return [
        ...c,
        {
          id: `item-${item.id}-${Date.now()}`,
          item,
          quantity: 1,
          unitPrice,
          customizations: defaultCustomizations,
        },
      ];
    });

    const variantLabel = defaultCustomizations.length > 0 ? ` (${defaultCustomizations.map((d) => d.optionName).join(', ')})` : '';
    showToast('success', `Added ${item.itemName}${variantLabel} to cart`);
  };

  const handleAddCustomizedItem = ({
    item,
    quantity,
    unitPriceWithCustomizations,
    customizations,
    notes: itemNotes,
  }: {
    item: CafeMenuItem;
    quantity: number;
    unitPriceWithCustomizations: number;
    customizations: SelectedCustomization[];
    notes?: string;
  }) => {
    playAudioFeedback('add');
    triggerCartBump(item.id);
    setCart((c) => [
      ...c,
      {
        id: `cust-${item.id}-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        item,
        quantity,
        unitPrice: unitPriceWithCustomizations,
        customizations,
        notes: itemNotes,
      },
    ]);
    showToast('success', `Added ${quantity}× ${item.itemName} (Customized)`);
  };

  const changeQty = (cartItemId: string, delta: number) => {
    triggerCartBump();
    setCart((c) =>
      c
        .map((x) => (x.id === cartItemId ? { ...x, quantity: Math.max(0, x.quantity + delta) } : x))
        .filter((x) => x.quantity > 0)
    );
  };

  const remove = (cartItemId: string) => {
    setCart((c) => c.filter((x) => x.id !== cartItemId));
  };

  // Financial calculations combining running order items + cart items
  const currentItems = useMemo(() => {
    return [
      ...(runningOrder?.items || []),
      ...cart.map((x) => ({
        itemName:
          x.customizations && x.customizations.length > 0
            ? `${x.item.itemName} (${x.customizations.map((c) => c.optionName).join(', ')})`
            : x.item.itemName,
        quantity: x.quantity,
        unitPrice: x.unitPrice,
        totalPrice: x.unitPrice * x.quantity,
      })),
    ];
  }, [runningOrder, cart]);

  const subtotal = useMemo(() => {
    return currentItems.reduce((s, x) => s + Number(x.totalPrice || 0), 0);
  }, [currentItems]);

  const gstRate = settings?.gstEnabled !== false ? Number(settings?.gstRate ?? 5) : 0;
  const gst = Number(((subtotal * gstRate) / 100).toFixed(2));

  const scEnabled =
    settings?.serviceChargeEnabled ??
    Number(settings?.serviceChargeRate ?? settings?.serviceCharge ?? 0) > 0;
  const serviceRate = scEnabled
    ? Number(settings?.serviceChargeRate ?? settings?.serviceCharge ?? 0)
    : 0;
  const service = Number(((subtotal * serviceRate) / 100).toFixed(2));

  const preRound = subtotal + gst + service;
  const total = settings?.roundOff ? Math.round(preRound) : Number(preRound.toFixed(2));
  const roundOff = Number((total - preRound).toFixed(2));

  // Order Type Change Handler (preserves intent and manages active order context)
  const handleOrderTypeChange = (newType: 'DINE_IN' | 'TAKEAWAY' | 'DELIVERY') => {
    if (newType === type) return;
    hasInitializedType.current = true;
    setType(newType);
    setCart([]);
    setLastKot(null);
    if (newType === 'DINE_IN') {
      setActiveOrderId(null);
    } else {
      setTableId('');
      const existing = orders.find(
        (o) =>
          !o.tableId &&
          o.orderType === newType &&
          !['COMPLETED', 'CANCELLED', 'PAID'].includes(o.status?.toUpperCase())
      );
      setActiveOrderId(existing ? existing.id : null);
    }
  };

  const validateCustomerDetails = () => {
    const errs: {
      customerName?: string;
      customerPhone?: string;
      deliveryAddress?: string;
    } = {};

    const nameTrim = customerName.trim();
    const phoneTrim = customerPhone.trim().replace(/\D/g, '');
    const addressTrim = deliveryAddress.trim();

    if (type === 'DELIVERY') {
      if (!nameTrim) {
        errs.customerName = 'Customer name is required for home delivery.';
      }
      if (!phoneTrim) {
        errs.customerPhone = '10-digit phone number is required for delivery.';
      } else if (phoneTrim.length !== 10 || !/^[6-9]\d{9}$/.test(phoneTrim)) {
        errs.customerPhone = 'Enter a valid 10-digit mobile number.';
      }
      if (!addressTrim) {
        errs.deliveryAddress = 'Delivery address is required.';
      }
    } else {
      if (phoneTrim && (phoneTrim.length !== 10 || !/^[6-9]\d{9}$/.test(phoneTrim))) {
        errs.customerPhone = 'Enter a valid 10-digit mobile number.';
      }
    }

    return errs;
  };

  // Send KOT Action (supports multiple KOTs on the SAME running order & bill, prevents duplicate submissions)
  const sendKOT = async () => {
    if (busy || isSubmittingKOT.current) return;
    if (!cart.length) {
      return showToast('error', 'Add at least one item before sending to kitchen');
    }
    if (type === 'DINE_IN' && !selectedTable) {
      return showToast('error', 'Select a table first');
    }

    const custErrs = validateCustomerDetails();
    if (Object.keys(custErrs).length > 0) {
      setCustomerErrors(custErrs);
      showToast('error', Object.values(custErrs)[0]);
      return;
    }
    setCustomerErrors({});

    isSubmittingKOT.current = true;
    setBusy(true);
    try {
      const res = await cafeService.sendKOT({
        branchId: effectiveBranchId,
        orderId: runningOrder?.id,
        existingOrderId: runningOrder?.id,
        tableId: type === 'DINE_IN' ? selectedTable?.id : null,
        tableNumber: type === 'DINE_IN' ? selectedTable?.tableNumber : undefined,
        orderType: type,
        items: cart.map((x) => {
          const custText =
            x.customizations && x.customizations.length > 0
              ? x.customizations.map((c) => c.optionName).join(' · ')
              : '';
          return {
            menuItemId: x.item.id,
            itemName: x.item.itemName,
            variant: custText || undefined,
            quantity: x.quantity,
            unitPrice: x.unitPrice,
            notes: x.notes
              ? custText
                ? `${custText} | Note: ${x.notes}`
                : x.notes
              : custText || undefined,
          };
        }),
        notes: notes.trim() || undefined,
        customerName: customerName.trim() || undefined,
        customerPhone: customerPhone.trim() || undefined,
        deliveryAddress: deliveryAddress.trim() || undefined,
      });

      // Maintain order type and active order ID
      hasInitializedType.current = true;
      setActiveOrderId(res.order.id);
      if (type === 'DINE_IN' && res.order.tableId) {
        setTableId(res.order.tableId);
        setTables((prev) =>
          prev.map((t) =>
            t.id === res.order.tableId || t.tableNumber === res.order.tableNumber
              ? { ...t, status: 'OCCUPIED', currentOrderId: res.order.id, currentOrderNumber: res.order.orderNumber }
              : t
          )
        );
      }
      setLastKot(res.kot);
      if (settings?.kotSoundAlert !== false) { playAudioFeedback('kot'); }
      setCart([]);
      setNotes('');

      // Auto-dispatch thermal KOT print if enabled in CafeSettings
      const shouldAutoPrint = (settings?.printKotWhenSent ?? true) && (settings?.kotPrinter ?? true);
      if (shouldAutoPrint) {
        handlePrintKotThermal(res.kot);
      }

      // Immediately update local orders list so UI renders instantly
      setOrders((prev) => {
        const orderWithBranch = { ...res.order, branchId: (res.order as any).branchId || effectiveBranchId || 1 };
        const idx = prev.findIndex((o) => o.id === res.order.id);
        if (idx >= 0) {
          const updated = [...prev];
          updated[idx] = orderWithBranch;
          return updated;
        }
        return [orderWithBranch, ...prev];
      });

      // Reload fresh data from service
      await load();
      showToast('success', `${res.kot.kotNumber} sent to Kitchen for Order ${res.order.orderNumber}`);
    } catch (e: any) {
      showToast('error', e?.message || 'Unable to send order to kitchen');
    } finally {
      setBusy(false);
      isSubmittingKOT.current = false;
    }
  };

  // Available payment methods from settings
  const availablePaymentMethods = useMemo(() => {
    const tagList = Array.isArray(settings?.paymentMethods) && settings.paymentMethods.length > 0
      ? settings.paymentMethods
      : Array.isArray(settings?.onlinePaymentMethods) && settings.onlinePaymentMethods.length > 0
      ? settings.onlinePaymentMethods
      : [];

    if (tagList.length > 0) {
      return tagList.map((tag) => {
        const t = tag.toUpperCase();
        let icon: React.ReactNode = <Tag size={17} />;
        let id = tag;

        if (t.includes('CASH')) {
          icon = <Banknote size={17} />;
          id = 'CASH';
        } else if (t.includes('UPI') || t.includes('QR')) {
          icon = <QrCode size={17} />;
          id = 'UPI';
        } else if (t.includes('CARD') || t.includes('POS')) {
          icon = <CreditCard size={17} />;
          id = 'CARD';
        } else if (t.includes('WALLET')) {
          icon = <Wallet size={17} />;
          id = 'WALLET';
        } else if (t.includes('BANK')) {
          icon = <Building2 size={17} />;
          id = 'NET_BANKING';
        } else if (t.includes('DUE') || t.includes('CREDIT')) {
          icon = <FileText size={17} />;
          id = 'DUE';
        } else if (t.includes('CHEQUE')) {
          icon = <ReceiptIndianRupee size={17} />;
          id = 'CHEQUE';
        }
        return { id, label: tag, icon };
      });
    }

    const list: { id: string; label: string; icon: React.ReactNode }[] = [];
    if (settings?.cashEnabled ?? true) list.push({ id: 'CASH', label: 'Cash', icon: <Banknote size={17} /> });
    if (settings?.upiEnabled ?? true) list.push({ id: 'UPI', label: 'UPI QR Scanner', icon: <QrCode size={17} /> });
    if (settings?.cardEnabled ?? true) list.push({ id: 'CARD', label: 'Card / POS', icon: <CreditCard size={17} /> });
    if (settings?.walletEnabled ?? true) list.push({ id: 'WALLET', label: 'Digital Wallet', icon: <Wallet size={17} /> });
    return list;
  }, [settings]);

  // Live calculation of bill totals factoring in discount
  const computedSettleBill = useMemo(() => {
    if (!settleBill) return null;
    const subtotal = Number(settleBill.subtotal || 0);
    let discAmount = 0;
    const val = Number(discountValue) || 0;
    if (val > 0) {
      if (discountType === 'PERCENT') {
        discAmount = Number(((subtotal * Math.min(100, val)) / 100).toFixed(2));
      } else {
        discAmount = Math.min(subtotal, val);
      }
    }

    const taxable = Math.max(0, subtotal - discAmount);
    const gstRate = Number(settleBill.gstRate || 0);
    const gstAmount = Number(((taxable * gstRate) / 100).toFixed(2));
    const scRate = Number(settleBill.serviceChargeRate || 0);
    const scAmount = Number(((taxable * scRate) / 100).toFixed(2));

    const preRound = taxable + gstAmount + scAmount;
    const roundOff = settings?.roundOff ?? true;
    const gTotal = roundOff ? Math.round(preRound) : Number(preRound.toFixed(2));
    const rOff = Number((gTotal - preRound).toFixed(2));

    return {
      subtotal,
      discountAmount: discAmount,
      discountPercentage: discountType === 'PERCENT' ? (Number(discountValue) || 0) : undefined,
      taxable,
      gstRate,
      gstAmount,
      serviceChargeRate: scRate,
      serviceChargeAmount: scAmount,
      roundOff: rOff,
      grandTotal: gTotal,
    };
  }, [settleBill, discountType, discountValue, settings]);

  const openSettleModal = (bill: CafeBill) => {
    setSettleBill(bill);
    setDiscountType(bill.discountPercentage ? 'PERCENT' : 'FLAT');
    setDiscountValue(bill.discountPercentage || bill.discountAmount || '');
    setDiscountReason(bill.discountReason || '');
    setTenderedAmount(String(bill.grandTotal));
    setTransactionRef('');
    setPaymentNotes('');
    setSettleErrors({});
    const upiMethod = availablePaymentMethods.find(m => m.id?.toUpperCase() === 'UPI')?.id;
    const defaultMethod = upiMethod || availablePaymentMethods[0]?.id || 'UPI';
    setSelectedPaymentMethod(defaultMethod);
    setIsSettleModalOpen(true);
  };

  // Request Final Bill Action (Opens Settle Modal directly in Live POS)
  const requestBill = async () => {
    const targetOrder = runningOrder
      || (activeOrderId ? orders.find((o) => o.id === activeOrderId) : null)
      || (selectedTable?.currentOrderId ? orders.find((o) => o.id === selectedTable.currentOrderId) : null);

    if (!targetOrder) {
      return showToast('error', 'Send an order to the kitchen first');
    }
    if (cart.length > 0) {
      return showToast('warning', 'You have un-sent items in the cart! Send KOT to kitchen or clear cart before settling bill.');
    }
    setBusy(true);
    try {
      let bill: CafeBill = await cafeService.requestBill(targetOrder.id);
      // Ensure bill items are populated from targetOrder if empty
      if (!bill.items || !bill.items.length) {
        bill = {
          ...bill,
          items: targetOrder.items || [],
        };
      }
      showToast('success', `${bill.billNumber} created for review & settlement`);
      await load();
      openSettleModal(bill);
    } catch (e: any) {
      showToast('error', e?.message || 'Unable to create final bill');
    } finally {
      setBusy(false);
    }
  };


  const handleConfirmSettlement = async () => {
    if (!settleBill || !computedSettleBill || isSettlingRef.current) return;

    const sErrs: { tenderedAmount?: string; discount?: string; transactionRef?: string } = {};

    // Validate discount if present
    if (discountValue !== '' && Number(discountValue) > 0) {
      const dNum = Number(discountValue);
      if (discountType === 'PERCENT' && (dNum < 0 || dNum > 100)) {
        sErrs.discount = 'Discount percentage must be between 0% and 100%.';
      } else if (discountType === 'FLAT' && (dNum < 0 || dNum > computedSettleBill.subtotal)) {
        sErrs.discount = `Flat discount cannot exceed subtotal (₹${computedSettleBill.subtotal.toFixed(2)}).`;
      }
    }

    // Validate cash tendered
    if (selectedPaymentMethod === 'CASH') {
      const tenderedNum = Number(tenderedAmount);
      if (isNaN(tenderedNum) || tenderedNum < computedSettleBill.grandTotal) {
        sErrs.tenderedAmount = `Tendered cash (₹${(Number(tenderedAmount) || 0).toFixed(2)}) is less than total due (₹${computedSettleBill.grandTotal.toFixed(2)}).`;
      }
    }

    if (Object.keys(sErrs).length > 0) {
      setSettleErrors(sErrs);
      showToast('error', Object.values(sErrs)[0]);
      return;
    }

    setSettleErrors({});

    try {
      isSettlingRef.current = true;
      setIsSettling(true);
      const res = await cafeService.processPayment({
        billId: settleBill.id,
        amount: computedSettleBill.grandTotal,
        tenderedAmount:
          selectedPaymentMethod === 'CASH'
            ? Number(tenderedAmount || computedSettleBill.grandTotal)
            : undefined,
        paymentMethod: selectedPaymentMethod,
        transactionRef: transactionRef.trim() || undefined,
        customerName: settleBill.customerName,
        notes: paymentNotes,
        discountAmount: computedSettleBill.discountAmount,
        discountPercentage: computedSettleBill.discountPercentage,
        discountReason: discountReason.trim() || undefined,
        autoFreeTable: autoFreeTable,
      });

      playAudioFeedback('settle');

      showToast(
        'success',
        `Bill ${res.bill.billNumber} settled via ${selectedPaymentMethod}! ${
          res.table ? `Table ${res.table.tableNumber} is now ${res.table.status.toLowerCase()}.` : 'Order completed.'
        }`
      );

      setIsSettleModalOpen(false);
      setSettleBill(null);

      // Open receipt for printing / viewing
      setSettledBill(res.bill);
      setSettledPayment(res.payment);
      setIsReceiptModalOpen(true);

      // Auto-print receipt directly to physical thermal printer if configured
      if (settings?.printReceiptOnPayment && res.bill?.id) {
        printBillHardware(res.bill.id, {
          printerName: settings?.receiptPrinter,
          paperWidth: (settings?.paperWidth as any) || (settings?.receiptPrinter?.includes('58mm') ? '58mm' : '80mm'),
          copies: settings?.receiptCopies === '2' ? 2 : 1,
          cutPaper: settings?.cutPaper ?? true,
          openCashDrawer: selectedPaymentMethod === 'CASH' && (settings?.openCashDrawer ?? false),
        })
          .then((printRes) => {
            if (printRes?.success) {
              showToast('success', `Receipt auto-printed on ${printRes.printerUsed || 'thermal printer'}`);
            }
          })
          .catch((err) => console.warn('Auto-print error:', err));
      }

      // Clear active cart & refresh
      setCart([]);
      setActiveOrderId(null);
      window.dispatchEvent(new Event('cafe_data_updated'));
      await load();
    } catch (err: any) {
      showToast('error', err?.message || 'Payment processing failed');
    } finally {
      setIsSettling(false);
      isSettlingRef.current = false;
    }
  };

  const [isPrintingDirect, setIsPrintingDirect] = useState<boolean>(false);

  const handleBrowserPrint = () => {
    const clearPrintState = () => document.body.classList.remove('printing-receipt');
    document.body.classList.add('printing-receipt');
    window.addEventListener('afterprint', clearPrintState, { once: true });
    window.print();
  };

const handleDirectHardwarePrint = async () => {
    if (!settledBill) return;
    setIsPrintingDirect(true);

    // 1. Try Bluetooth Thermal Printer first (shows browser device pairing dialog)
    if (bluetoothPrinterService.isSupported()) {
      try {
        const printerName = await printBillViaBluetooth(settledBill, settledPayment, settings);
        showToast('success', `Receipt printed successfully via Bluetooth (${printerName})!`);
        setIsPrintingDirect(false);
        return;
      } catch (btErr: any) {
        console.warn('Bluetooth receipt print error/cancelled:', btErr);
        if (btErr?.name === 'NotFoundError' || btErr?.message?.includes('User cancelled')) {
          showToast('info', 'Bluetooth printer selection was cancelled.');
          setIsPrintingDirect(false);
          return;
        }
      }
    }

    // 2. Fallback to OS direct hardware printer spooler
    try {
      const res = await printBillHardware(settledBill.id, {
        printerName: settings?.receiptPrinter,
        paperWidth: settings?.receiptPrinter?.includes('58mm') ? '58mm' : '80mm',
        copies: settings?.receiptCopies === '2' ? 2 : 1,
        cutPaper: settings?.cutPaper ?? true,
        openCashDrawer: settings?.openCashDrawer ?? false,
      });

      if (res?.success) {
        showToast('success', `Receipt printed on ${res.printerUsed || 'thermal printer'}!`);
      } else {
        showToast('error', res?.message || 'Printer failed to respond. Opening browser print dialog.');
        handleBrowserPrint();
      }
    } catch (err: any) {
      showToast('error', 'Hardware print error. Falling back to browser print.');
      handleBrowserPrint();
    } finally {
      setIsPrintingDirect(false);
    }
  };

  const handlePrintKotThermal = async (kot: CafeKOT) => {
    setIsPrintingKotHardware(true);

    // 1. Try Bluetooth Thermal Printer first (shows browser device pairing dialog)
    if (bluetoothPrinterService.isSupported()) {
      try {
        const printerName = await printKotViaBluetooth(kot, settings);
        showToast('success', `KOT #${kot.kotNumber} printed successfully via Bluetooth (${printerName})!`);
        setIsPrintingKotHardware(false);
        return;
      } catch (btErr: any) {
        console.warn('Bluetooth KOT print error/cancelled:', btErr);
        if (btErr?.name === 'NotFoundError' || btErr?.message?.includes('User cancelled')) {
          showToast('info', 'Bluetooth printer selection was cancelled.');
          setIsPrintingKotHardware(false);
          return;
        }
      }
    }

    // 2. Fallback to OS direct hardware printer spooler
    try {
      const kotPrinterName = settings?.kotPrinterDevice || settings?.receiptPrinter;
      const paperWidth = (settings?.paperWidth as any) || ((kotPrinterName?.includes('58mm') || settings?.receiptPrinter?.includes('58mm')) ? '58mm' : '80mm');
      const copies = settings?.kotCopies ? parseInt(settings.kotCopies.replace(/\D/g, '')) || 1 : 1;

      const res = await printKotHardware(kot.orderId, {
        printerName: kotPrinterName,
        paperWidth,
        copies,
        cutPaper: settings?.cutPaper ?? true,
        kotId: kot.id,
        kotNumber: kot.kotNumber,
      });

      if (res?.success) {
        showToast('success', `KOT ${kot.kotNumber} printed to thermal printer (${res.printerUsed || 'Ready'})!`);
        setIsPrintingKotHardware(false);
        return;
      } else {
        showToast('warning', res?.message || 'Thermal printer offline. Opening preview.');
        setSelectedKotForPreview(kot);
      }
    } catch (err: any) {
      console.warn('Hardware KOT print failed:', err);
      showToast('warning', 'Direct thermal printer offline. Opening preview.');
      setSelectedKotForPreview(kot);
    } finally {
      setIsPrintingKotHardware(false);
    }
  };

  const handleBrowserKotPrint = () => {
    const clearPrintState = () => document.body.classList.remove('printing-kot');
    document.body.classList.add('printing-kot');
    window.addEventListener('afterprint', clearPrintState, { once: true });
    window.print();
  };

  const handlePrintReceipt = () => {
    if (settings?.directPrintEnabled !== false) {
      handleDirectHardwarePrint();
    } else {
      handleBrowserPrint();
    }
  };

  const handleShareReceiptPdf = async () => {
    if (!settledBill) return;
    try {
      showToast('info', 'Generating Tax Invoice & Receipt PDF...');
      const res = await shareBillReceiptPdf(settledBill, settledPayment, settings);
      if (res.success) {
        if (res.method === 'web-share') {
          showToast('success', 'Receipt PDF shared successfully!');
        } else if (res.method === 'download-and-whatsapp') {
          showToast('success', 'Receipt PDF downloaded & WhatsApp opened!');
        } else {
          showToast('success', 'Receipt PDF downloaded!');
        }
      }
    } catch (err: any) {
      showToast('error', `Failed to share receipt: ${err?.message || 'Error'}`);
    }
  };

  // Order types filtered by Cafe Settings
  const enabledTypes = useMemo(() => {
    return [
      settings?.dineInEnabled !== false ? 'DINE_IN' : null,
      settings?.takeawayEnabled !== false ? 'TAKEAWAY' : null,
      settings?.deliveryEnabled !== false ? 'DELIVERY' : null,
    ].filter(Boolean) as ('DINE_IN' | 'TAKEAWAY' | 'DELIVERY')[];
  }, [settings]);


  // Render Cart Panel - Reusable for Sticky Desktop Column & Slide-over Drawer
  const renderCartPanel = (isInsideDrawer: boolean = false) => {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
        {/* Cart Top Header (when rendered in standard sticky desktop column) */}
        {!isInsideDrawer && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {isMobile && (
                <button
                  type="button"
                  className="btn btn-sm btn-outline"
                  onClick={() => setMobileTab('menu')}
                  style={{ fontSize: 12, padding: '4px 10px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                >
                  <ArrowLeft size={13} />
                  <span>Menu</span>
                </button>
              )}
              <h2 style={{ margin: 0, fontSize: 17, display: 'flex', alignItems: 'center', gap: 7, fontWeight: 800 }}>
                <ShoppingBag size={18} className={isCartBumping ? 'livepos-cart-bump' : ''} />
                <span>{dict.pos.cartTitle} {type === 'TAKEAWAY' ? `(${dict.pos.takeaway})` : type === 'DELIVERY' ? `(${dict.pos.delivery})` : selectedTable ? `(${selectedTable.tableNumber})` : ''}</span>
              </h2>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              {runningOrder && type !== 'DINE_IN' && (
                <button
                  className="btn btn-sm btn-outline"
                  onClick={() => {
                    setActiveOrderId(-1);
                    setCart([]);
                    setLastKot(null);
                    setNotes('');
                    setCustomerName('');
                    setCustomerPhone('');
                    setDeliveryAddress('');
                  }}
                  title="Start a new Takeaway/Delivery order"
                  style={{ fontSize: 11, padding: '3px 8px' }}
                >
                  + {dict.pos.newOrder || 'New Order'}
                </button>
              )}
              {cart.length > 0 && (
                <button
                  className="btn btn-sm btn-outline"
                  onClick={() => setCart([])}
                  style={{ fontSize: 11, padding: '3px 8px' }}
                >
                  {dict.pos.clearCart}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Action controls when rendered inside Slide-over Drawer */}
        {isInsideDrawer && (
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6, marginBottom: 8 }}>
            {runningOrder && type !== 'DINE_IN' && (
              <button
                className="btn btn-sm btn-outline"
                onClick={() => {
                  setActiveOrderId(-1);
                  setCart([]);
                  setLastKot(null);
                  setNotes('');
                  setCustomerName('');
                  setCustomerPhone('');
                  setDeliveryAddress('');
                }}
                style={{ fontSize: 11, padding: '3px 8px' }}
              >
                + {dict.pos.newOrder || 'New Order'}
              </button>
            )}
            {cart.length > 0 && (
              <button
                className="btn btn-sm btn-outline"
                onClick={() => setCart([])}
                style={{ fontSize: 11, padding: '3px 8px' }}
              >
                {dict.pos.clearCart}
              </button>
            )}
          </div>
        )}

        {/* Segmented Control Switcher: Cart vs KOT Section */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            background: '#F1F5F9',
            padding: '3px',
            borderRadius: '9px',
            marginBottom: '10px',
            gap: '4px',
          }}
        >
          <button
            type="button"
            onClick={() => setSidePanelTab('cart')}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              padding: '6px 8px',
              borderRadius: '7px',
              border: 'none',
              background: sidePanelTab === 'cart' ? '#FFFFFF' : 'transparent',
              boxShadow: sidePanelTab === 'cart' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
              color: sidePanelTab === 'cart' ? '#0F172A' : '#64748B',
              fontWeight: sidePanelTab === 'cart' ? 750 : 600,
              fontSize: '0.80rem',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <ShoppingBag size={14} color={sidePanelTab === 'cart' ? '#C18553' : '#64748B'} />
            <span>Order Cart</span>
            {currentItems.length > 0 && (
              <span
                style={{
                  background: sidePanelTab === 'cart' ? '#C18553' : '#94A3B8',
                  color: '#FFFFFF',
                  fontSize: '0.68rem',
                  padding: '1px 6px',
                  borderRadius: '999px',
                  fontWeight: 700,
                }}
              >
                {currentItems.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setSidePanelTab('kots')}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              padding: '6px 8px',
              borderRadius: '7px',
              border: 'none',
              background: sidePanelTab === 'kots' ? '#FFFFFF' : 'transparent',
              boxShadow: sidePanelTab === 'kots' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
              color: sidePanelTab === 'kots' ? '#C18553' : '#64748B',
              fontWeight: sidePanelTab === 'kots' ? 750 : 600,
              fontSize: '0.80rem',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <Flame size={14} color={sidePanelTab === 'kots' ? '#C18553' : '#64748B'} />
            <span>KOT Section</span>
            {activeTableKots.length > 0 && (
              <span
                style={{
                  background: sidePanelTab === 'kots' ? '#C18553' : '#94A3B8',
                  color: '#FFFFFF',
                  fontSize: '0.68rem',
                  padding: '1px 6px',
                  borderRadius: '999px',
                  fontWeight: 700,
                }}
              >
                {activeTableKots.length}
              </span>
            )}
          </button>
        </div>

        {/* TAB 1: KOT SECTION */}
        {sidePanelTab === 'kots' ? (
          <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            {/* Table & Status Info Bar */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '8px 10px',
                background: '#FFFBF5',
                borderRadius: '8px',
                border: '1px solid #F6D8BC',
                marginBottom: '10px',
                fontSize: '0.78rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <ChefHat size={14} color="#C18553" />
                <span style={{ fontWeight: 700, color: '#451A03' }}>
                  {type === 'DINE_IN'
                    ? selectedTable
                      ? `Table ${selectedTable.tableNumber} Tickets`
                      : 'All Active KOTs'
                    : `${type} KOTs`}
                </span>
              </div>
              <span style={{ color: '#92400E', fontWeight: 650, fontSize: '0.72rem' }}>
                {activeTableKots.length} {activeTableKots.length === 1 ? 'ticket' : 'tickets'}
              </span>
            </div>

            {/* KOT List */}
            <div
              style={{
                flex: 1,
                maxHeight: isInsideDrawer ? '55vh' : '420px',
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                paddingRight: '4px',
              }}
            >
              {activeTableKots.length === 0 ? (
                <div
                  style={{
                    padding: '36px 16px',
                    textAlign: 'center',
                    background: '#F8FAFC',
                    borderRadius: '10px',
                    border: '1px dashed #CBD5E1',
                    margin: '10px 0',
                  }}
                >
                  <ChefHat size={32} color="#94A3B8" style={{ margin: '0 auto 8px' }} />
                  <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#334155' }}>
                    No KOTs generated yet
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '4px', maxWidth: '240px', marginInline: 'auto', lineHeight: 1.4 }}>
                    Select menu items and click <strong>"Send KOT"</strong> to dispatch orders to kitchen & thermal printer.
                  </div>
                  <button
                    type="button"
                    onClick={() => setSidePanelTab('cart')}
                    className="btn btn-sm btn-outline"
                    style={{ marginTop: '12px', fontSize: '0.78rem' }}
                  >
                    ← Back to Cart
                  </button>
                </div>
              ) : (
                activeTableKots.map((kot) => {
                  const statusColors: Record<string, { bg: string; text: string; border: string }> = {
                    PENDING: { bg: '#FEF3C7', text: '#92400E', border: '#FDE68A' },
                    PREPARING: { bg: '#DBEAFE', text: '#1E40AF', border: '#BFDBFE' },
                    READY: { bg: '#DCFCE7', text: '#166534', border: '#BBF7D0' },
                    SERVED: { bg: '#F1F5F9', text: '#475569', border: '#E2E8F0' },
                    CANCELLED: { bg: '#FEE2E2', text: '#991B1B', border: '#FECACA' },
                  };
                  const st = (kot.status || 'PENDING').toUpperCase();
                  const badgeStyle = statusColors[st] || statusColors.PENDING;

                  return (
                    <div
                      key={kot.id}
                      style={{
                        padding: '12px',
                        borderRadius: '10px',
                        background: '#FFFFFF',
                        border: '1px solid #E2E8F0',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px',
                      }}
                    >
                      {/* KOT Header */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span style={{ fontWeight: 850, fontSize: '0.90rem', color: '#0F172A' }}>
                            {kot.kotNumber}
                          </span>
                          <span
                            style={{
                              fontSize: '0.66rem',
                              padding: '2px 7px',
                              borderRadius: '999px',
                              fontWeight: 750,
                              background: badgeStyle.bg,
                              color: badgeStyle.text,
                              border: `1px solid ${badgeStyle.border}`,
                            }}
                          >
                            {kot.status || 'PENDING'}
                          </span>
                        </div>

                        <span style={{ fontSize: '0.70rem', color: '#64748B' }}>
                          {kot.createdAt ? new Date(kot.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                        </span>
                      </div>

                      {/* Order info badge */}
                      <div style={{ fontSize: '0.72rem', color: '#64748B', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <span>Order #{kot.orderNumber || kot.orderId}</span>
                        {kot.tableNumber && <span>• Table {kot.tableNumber}</span>}
                        {kot.orderType && <span>• {kot.orderType}</span>}
                      </div>

                      {/* Items */}
                      <div
                        style={{
                          background: '#F8FAFC',
                          borderRadius: '6px',
                          padding: '8px 10px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '6px',
                          border: '1px solid #F1F5F9',
                        }}
                      >
                        {kot.items?.map((it, itIdx) => (
                          <div key={it.id || itIdx} style={{ fontSize: '0.80rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                              <span style={{ fontWeight: 700, color: '#1E293B' }}>
                                {it.quantity}× {it.itemName}
                              </span>
                            </div>
                            {it.variant && (
                              <div style={{ fontSize: '0.70rem', color: '#64748B', marginTop: '1px', fontStyle: 'italic' }}>
                                {it.variant}
                              </div>
                            )}
                            {it.notes && (
                              <div style={{ fontSize: '0.70rem', color: '#D97706', marginTop: '1px', fontWeight: 600 }}>
                                Note: {it.notes}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>

                      {kot.notes && (
                        <div style={{ fontSize: '0.72rem', color: '#D97706', fontStyle: 'italic' }}>
                          {kot.notes}
                        </div>
                      )}

                      {/* Action buttons on KOT Ticket */}
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '6px', marginTop: '4px' }}>
                        <button
                          type="button"
                          onClick={() => setSelectedKotForPreview(kot)}
                          className="btn btn-sm btn-secondary"
                          style={{ fontSize: '0.72rem', padding: '3px 8px', height: '28px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                          title="View thermal slip preview"
                        >
                          <FileText size={12} />
                          <span>Slip</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handlePrintKotThermal(kot)}
                          disabled={isPrintingKotHardware}
                          className="btn btn-sm"
                          style={{
                            fontSize: '0.72rem',
                            padding: '3px 10px',
                            height: '28px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            background: '#C18553',
                            color: '#FFFFFF',
                            border: '1px solid #A86D3E',
                            fontWeight: 700,
                          }}
                          title="Direct print to thermal printer"
                        >
                          <Printer size={12} />
                          <span>{isPrintingKotHardware ? 'Printing...' : 'Print Thermal'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Quick Kitchen Navigation button */}
            <div style={{ marginTop: '10px', paddingTop: '8px', borderTop: '1px solid #E2E8F0' }}>
              <button
                type="button"
                onClick={() => navigate('/cafe/kitchen')}
                className="btn btn-sm btn-outline"
                style={{
                  width: '100%',
                  height: '34px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  fontSize: '0.78rem',
                  fontWeight: 650,
                  color: '#475569',
                }}
              >
                <span>Open Full Kitchen Display (KDS)</span>
                <ArrowRight size={13} />
              </button>
            </div>
          </div>
        ) : (
          /* TAB 2: ORDER CART (Standard POS Cart Flow) */
          <>
            {/* Current Items List */}
            <div
              style={{
                maxHeight: isInsideDrawer ? '44vh' : '320px',
                overflowY: 'auto',
                marginTop: isInsideDrawer ? 0 : 4,
                paddingRight: 4,
              }}
            >
              {/* Running Order Items */}
              {runningOrder?.items.map((i, idx) => (
                <div
                  key={`${i.id}-${idx}`}
                  style={{
                    padding: '8px 0',
                    borderBottom: '1px solid #eef2f7',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: 13,
                    color: '#475569',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ fontWeight: 600, color: '#1e293b' }}>
                        {translateDbText(i.itemName, language)} × {i.quantity}
                      </span>
                      <span
                        style={{
                          fontSize: 10,
                          background: '#dcfce7',
                          color: '#166534',
                          padding: '1px 6px',
                          borderRadius: 4,
                          fontWeight: 700,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 3,
                        }}
                        title="Already sent to kitchen"
                      >
                        <ChefHat size={11} /> KOT Sent
                      </span>
                    </div>
                    {i.variant && (
                      <div style={{ fontSize: 11, color: 'var(--text-primary, #332218)', marginTop: 2 }}>
                        {translateDbText(i.variant, language)}
                      </div>
                    )}
                    {i.notes && (
                      <div style={{ fontSize: 11, color: '#d97706', fontStyle: 'italic', marginTop: 2 }}>
                        Note: {translateDbText(i.notes, language)}
                      </div>
                    )}
                  </div>
                  <b style={{ color: 'var(--text-primary, #332218)' }}>{money(i.totalPrice)}</b>
                </div>
              ))}

              {/* Newly added items in cart */}
              {cart.map((x) => (
                <div
                  key={x.id}
                  className={recentlyAddedId === x.item.id ? 'livepos-row-new' : ''}
                  style={{ padding: '10px 0', borderBottom: '1px solid #eef2f7', borderRadius: '4px' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ flex: 1, paddingRight: 8 }}>
                      <div style={{ fontWeight: 750, fontSize: '0.92rem', color: '#1E293B' }}>
                        {translateDbText(x.item.itemName, language)}
                      </div>

                      {x.customizations && x.customizations.length > 0 && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 3 }}>
                          {x.customizations.map((c, cIdx) => (
                            <span
                              key={cIdx}
                              style={{
                                fontSize: '0.72rem',
                                backgroundColor: '#F7F6F3',
                                border: '1px solid #E2E8F0',
                                color: 'var(--text-primary, #332218)',
                                padding: '1px 6px',
                                borderRadius: 4,
                                fontWeight: 600,
                              }}
                            >
                              {c.optionName} {c.price > 0 ? `(+₹${c.price.toFixed(2)})` : ''}
                            </span>
                          ))}
                        </div>
                      )}

                      {x.notes && (
                        <div style={{ fontSize: 11, color: '#D97706', fontStyle: 'italic', marginTop: 3 }}>
                          Note: {x.notes}
                        </div>
                      )}

                      <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: 2 }}>
                        {x.quantity > 1 ? `${x.quantity} × ${money(x.unitPrice)}` : money(x.unitPrice)}
                      </div>
                    </div>

                    <b style={{ color: 'var(--text-primary, #332218)', fontSize: '0.95rem', whiteSpace: 'nowrap' }}>
                      {money(x.unitPrice * x.quantity)}
                    </b>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '8px' }}>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline cafe-pos-stepper-btn"
                      onClick={() => changeQty(x.id, -1)}
                      aria-label={`Decrease quantity of ${x.item.itemName}`}
                    >
                      <Minus size={13} />
                    </button>
                    <span style={{ fontWeight: 700, minWidth: 24, textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}>
                      {x.quantity}
                    </span>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline cafe-pos-stepper-btn"
                      onClick={() => changeQty(x.id, 1)}
                      aria-label={`Increase quantity of ${x.item.itemName}`}
                    >
                      <Plus size={13} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline cafe-pos-stepper-btn"
                      onClick={() => remove(x.id)}
                      aria-label={`Remove ${x.item.itemName} from order`}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}

              {!currentItems.length && (
                <div style={{ textAlign: 'center', color: '#94a3b8', padding: '40px 16px' }}>
                  {dict.pos.cartEmpty}
                </div>
              )}
            </div>

            {/* Notes Input */}
            <div style={{ marginTop: '10px', marginBottom: '10px' }}>
              <input
                className="input"
                style={{ fontSize: '0.82rem', padding: '6px 10px', height: '32px' }}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={dict.pos.baristaNotes || 'Add kitchen/preparation note...'}
              />
            </div>

            {/* Billing Breakdown */}
            <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '4px' }}>
                <span>{dict.pos.subtotal}</span>
                <b style={{ fontVariantNumeric: 'tabular-nums' }}>{money(subtotal)}</b>
              </div>
              {settings?.gstEnabled !== false && (
                <>
                  {settings?.splitGst !== false ? (
                    <>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#475569', marginBottom: '2px' }}>
                        <span>CGST ({(gstRate / 2).toFixed(1)}%)</span>
                        <span style={{ fontVariantNumeric: 'tabular-nums' }}>{money(gst / 2)}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#475569', marginBottom: '4px' }}>
                        <span>SGST ({(gstRate / 2).toFixed(1)}%)</span>
                        <span style={{ fontVariantNumeric: 'tabular-nums' }}>{money(gst / 2)}</span>
                      </div>
                    </>
                  ) : (
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '4px' }}>
                      <span>IGST ({gstRate}%)</span>
                      <span style={{ fontVariantNumeric: 'tabular-nums' }}>{money(gst)}</span>
                    </div>
                  )}
                </>
              )}
              {serviceRate > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '4px' }}>
                  <span>Service Charge ({serviceRate}%)</span>
                  <span style={{ fontVariantNumeric: 'tabular-nums' }}>{money(service)}</span>
                </div>
              )}
              {settings?.roundOff && roundOff !== 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: '#64748b', marginBottom: '4px' }}>
                  <span>{dict.pos.roundOff || 'Round Off'}</span>
                  <span style={{ fontVariantNumeric: 'tabular-nums' }}>{money(roundOff)}</span>
                </div>
              )}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '18px',
                  fontWeight: 800,
                  marginTop: '8px',
                }}
              >
                <span>{dict.pos.grandTotal}</span>
                <span style={{ fontVariantNumeric: 'tabular-nums' }}>{money(total)}</span>
              </div>
            </div>

            {/* Action Buttons: Send to Kitchen & Final Bill */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '12px' }}>
              <button
                type="button"
                className="btn btn-cafe"
                onClick={sendKOT}
                disabled={busy || !cart.length}
                title={cart.length ? dict.pos.sendKotBtn : 'Add items from menu first'}
                style={{
                  height: '38px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  fontSize: '0.84rem',
                  fontWeight: 700,
                  borderRadius: '8px',
                  pointerEvents: busy || !cart.length ? 'none' : 'auto',
                  opacity: busy || !cart.length ? 0.6 : 1,
                }}
              >
                <Send size={15} /> {busy ? dict.pos.sendingKot : dict.pos.sendKotBtn}
              </button>
              <button
                type="button"
                className="btn btn-outline"
                onClick={requestBill}
                disabled={busy || (!runningOrder && !activeOrderId && !selectedTable?.currentOrderId)}
                title={runningOrder || activeOrderId || selectedTable?.currentOrderId ? dict.pos.settleBillBtn : 'Send order to kitchen first'}
                style={{
                  height: '38px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  fontSize: '0.84rem',
                  fontWeight: 700,
                  borderRadius: '8px',
                  pointerEvents: busy || (!runningOrder && !activeOrderId && !selectedTable?.currentOrderId) ? 'none' : 'auto',
                  opacity: busy || (!runningOrder && !activeOrderId && !selectedTable?.currentOrderId) ? 0.6 : 1,
                  borderColor: (runningOrder || activeOrderId || selectedTable?.currentOrderId) ? 'var(--primary, #C18553)' : undefined,
                  color: (runningOrder || activeOrderId || selectedTable?.currentOrderId) ? 'var(--primary, #C18553)' : undefined,
                  background: (runningOrder || activeOrderId || selectedTable?.currentOrderId) ? '#F0FDF4' : undefined,
                }}
              >
                <ReceiptIndianRupee size={15} /> {dict.pos.settleBillBtn}
              </button>
            </div>

            {/* Dispatched KOT Banner */}
            {lastKot && (
              <div
                style={{
                  marginTop: 10,
                  padding: '10px 14px',
                  borderRadius: 9,
                  background: '#F0FDF4',
                  border: '1px solid #BBF7D0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  fontSize: 13,
                  color: '#166534',
                }}
              >
                <div>
                  <div style={{ fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Check size={14} color="#16A34A" />
                    <span>{lastKot.kotNumber} Dispatched to Kitchen</span>
                  </div>
                  <div style={{ fontSize: 11, color: '#15803D', marginTop: 2 }}>
                    Linked to Order #{lastKot.orderNumber} ({type === 'DINE_IN' ? `Table ${selectedTable?.tableNumber || ''}` : type})
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <button
                    type="button"
                    onClick={() => setSelectedKotForPreview(lastKot)}
                    className="btn btn-sm btn-secondary"
                    style={{
                      fontSize: 11,
                      padding: '3px 8px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                    }}
                    title="View KOT thermal slip preview"
                  >
                    <FileText size={12} />
                    <span>Slip</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePrintKotThermal(lastKot)}
                    disabled={isPrintingKotHardware}
                    className="btn btn-sm"
                    style={{
                      fontSize: 11,
                      padding: '3px 8px',
                      background: '#DCFCE7',
                      color: '#166534',
                      border: '1px solid #86EFAC',
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                    }}
                    title="Print ticket on thermal printer"
                  >
                    <Printer size={12} />
                    <span>Print</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSidePanelTab('kots')}
                    className="btn btn-sm"
                    style={{
                      fontSize: 11,
                      padding: '3px 8px',
                      background: '#FFFFFF',
                      color: '#166534',
                      border: '1px solid #BBF7D0',
                      fontWeight: 700,
                    }}
                  >
                    View KOTs
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    );
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '20px',
        paddingBottom: '40px',
        width: '100%',
        maxWidth: '100%',
        boxSizing: 'border-box',
      }}
    >
      {/* Header - Matching Settings container structure */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '14px',
          borderBottom: '1px solid var(--border-subtle)',
          paddingBottom: '16px',
          width: '100%',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-main)', margin: 0, letterSpacing: '-0.02em' }}>
              {dict.pos.liveCafePos || dict.pos.posTerminal || 'Live Cafe POS'}
            </h1>
           
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.84rem', marginTop: '4px', margin: 0, fontWeight: 400 }}>
            {dict.pos.livePosSubtitle || dict.pos.subtitle || 'One running order can receive multiple KOTs and one shared bill.'}
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="btn btn-outline btn-sm"
            style={{
              height: '36px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              borderRadius: '999px',
              padding: '0 14px',
              fontWeight: 600,
              fontSize: '0.82rem',
            }}
            title="Reload live menu, tables and orders from backend"
            aria-label="Refresh live menu, tables and orders"
          >
            <RefreshCw size={14} className={isRefreshing ? 'animate-spin' : ''} />
            <span>{isRefreshing ? (dict.common?.loading || 'Refreshing...') : (dict.common?.refresh || 'Refresh')}</span>
          </button>
        </div>
      </div>

      {/* Mobile Tab Switcher */}
      {isMobile && (
        <div
          role="tablist"
          aria-label="POS Views"
          style={{
            display: 'flex',
            background: '#F1F5F9',
            padding: '4px',
            borderRadius: '12px',
            width: '100%',
            boxSizing: 'border-box',
            marginBottom: '4px',
          }}
        >
          <button
            type="button"
            role="tab"
            aria-selected={mobileTab === 'menu'}
            onClick={() => setMobileTab('menu')}
            style={{
              flex: 1,
              height: '38px',
              borderRadius: '8px',
              border: 'none',
              background: mobileTab === 'menu' ? '#FFFFFF' : 'transparent',
              color: mobileTab === 'menu' ? 'var(--text-main, #0F172A)' : '#64748B',
              fontWeight: mobileTab === 'menu' ? 750 : 600,
              fontSize: '0.82rem',
              boxShadow: mobileTab === 'menu' ? '0 1px 4px rgba(0,0,0,0.06)' : 'none',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
            }}
          >
            <UtensilsCrossed size={14} />
            <span>{dict.pos.allItems || 'Menu Items'} ({filtered.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mobileTab === 'cart'}
            onClick={() => setMobileTab('cart')}
            style={{
              flex: 1,
              height: '38px',
              borderRadius: '8px',
              border: 'none',
              background: mobileTab === 'cart' ? '#FFFFFF' : 'transparent',
              color: mobileTab === 'cart' ? 'var(--text-main, #0F172A)' : '#64748B',
              fontWeight: mobileTab === 'cart' ? 750 : 600,
              fontSize: '0.82rem',
              boxShadow: mobileTab === 'cart' ? '0 1px 4px rgba(0,0,0,0.06)' : 'none',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
            }}
          >
            <ShoppingBag size={14} />
            <span>{dict.pos.currentOrder || 'Order'} ({currentItems.length}) · {money(total)}</span>
          </button>
        </div>
      )}

      {/* Main Layout Grid - Properly contained without horizontal or vertical blowout */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: isNarrow ? '1fr' : 'minmax(0, 1.55fr) minmax(360px, 1fr)',
          gap: '20px',
          alignItems: 'start',
          width: '100%',
          maxWidth: '100%',
          boxSizing: 'border-box',
        }}
      >
        {/* Left Column: Menu & Ordering Controls */}
        {(!isMobile || mobileTab === 'menu') && (
          <section
            className="card"
            style={{
              padding: '20px',
              minWidth: 0,
              maxWidth: '100%',
              boxSizing: 'border-box',
            }}
          >
          {/* Order Type Toggle Buttons */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
            {enabledTypes.map((t) => (
              <button
                key={t}
                className={`btn ${type === t ? 'btn-cafe' : 'btn-outline'}`}
                onClick={() => handleOrderTypeChange(t)}
              >
                {t === 'DINE_IN' ? dict.pos.dineIn : t === 'TAKEAWAY' ? dict.pos.takeaway : dict.pos.delivery}
              </button>
            ))}
          </div>

          {/* Dine-In: Table Selection */}
          {type === 'DINE_IN' && (
            <div className="form-group" style={{ marginBottom: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <label className="form-label" style={{ margin: 0, fontWeight: 700, fontSize: '0.85rem' }}>
                  {dict.pos.tableNumber}
                </label>
                {selectedTable && (
                  <span style={{ fontSize: '0.74rem', color: '#64748B' }}>
                    {selectedTable.section ? `${selectedTable.section} • ` : ''}{selectedTable.seatingCapacity} Seats
                  </span>
                )}
              </div>

              <div ref={tableDropdownRef} className="livepos-table-select-wrapper">
                <button
                  type="button"
                  onClick={() => setIsTableDropdownOpen((prev) => !prev)}
                  className={`livepos-table-select-trigger ${isTableDropdownOpen ? 'active' : ''}`}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, overflow: 'hidden' }}>
                    {selectedTable ? (
                      <>
                        <span style={{ fontWeight: 750, color: '#0F172A', fontSize: '0.90rem' }}>
                          {selectedTable.tableNumber}
                        </span>
                        <span className="livepos-table-pill-seats">
                          {selectedTable.seatingCapacity} Seats
                        </span>
                        {selectedTable.section && (
                          <span className="livepos-table-pill-section">
                            {selectedTable.section}
                          </span>
                        )}
                      </>
                    ) : (
                      <span style={{ color: '#64748B', fontSize: '0.875rem' }}>
                        {dict.pos.selectATable || 'Select Table'}
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                    {selectedTable && (
                      <>
                        <span className={`livepos-table-status-badge ${selectedTable.status.toLowerCase()}`}>
                          <span className="livepos-table-status-dot" />
                          <span>{selectedTable.status}</span>
                        </span>
                        <span
                          role="button"
                          tabIndex={0}
                          onClick={(e) => {
                            e.stopPropagation();
                            setTableId('');
                          }}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            width: 20,
                            height: 20,
                            borderRadius: '50%',
                            background: '#F1F5F9',
                            color: '#64748B',
                            cursor: 'pointer',
                          }}
                          title="Clear table selection"
                        >
                          <X size={12} />
                        </span>
                      </>
                    )}
                    <ChevronDown
                      size={16}
                      style={{
                        color: '#64748B',
                        transform: isTableDropdownOpen ? 'rotate(180deg)' : 'none',
                        transition: 'transform 0.15s ease',
                      }}
                    />
                  </div>
                </button>

                {isTableDropdownOpen && (
                  <div className="livepos-table-dropdown-popover">
                    <div className="livepos-table-items-scroll">
                      {availableTables.length === 0 ? (
                        <div style={{ padding: '16px 12px', textAlign: 'center', fontSize: '0.82rem', color: '#94A3B8' }}>
                          No tables configured
                        </div>
                      ) : (
                        availableTables.map((t) => {
                          const isSelected = tableId === t.id;
                          return (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => {
                                setTableId(t.id);
                                setIsTableDropdownOpen(false);
                              }}
                              className={`livepos-table-item-btn ${isSelected ? 'selected' : ''}`}
                            >
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                  <span style={{ fontWeight: 700, fontSize: '0.88rem', color: '#0F172A' }}>
                                    {t.tableNumber}
                                  </span>
                                  <span className="livepos-table-pill-seats">
                                    {t.seatingCapacity} Seats
                                  </span>
                                  {t.section && (
                                    <span style={{ fontSize: '0.74rem', color: '#64748B' }}>
                                      {t.section}
                                    </span>
                                  )}
                                </div>
                                {t.currentOrderNumber && (
                                  <span style={{ fontSize: '0.74rem', color: '#B45309' }}>
                                    Active Order: {t.currentOrderNumber}
                                  </span>
                                )}
                              </div>

                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <span className={`livepos-table-status-badge ${t.status.toLowerCase()}`}>
                                  <span className="livepos-table-status-dot" />
                                  <span>{t.status}</span>
                                </span>
                                {isSelected && (
                                  <Check size={16} color="#C18553" strokeWidth={2.5} />
                                )}
                              </div>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Takeaway & Delivery Customer Details */}
          {(type === 'TAKEAWAY' || type === 'DELIVERY') && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: type === 'DELIVERY' ? 'repeat(auto-fit, minmax(140px, 1fr))' : '1fr 1fr',
                gap: 10,
                marginBottom: 14,
                width: '100%',
              }}
            >
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" style={{ fontSize: 12 }}>
                  {dict.pos.customerName} {type === 'DELIVERY' && <span style={{ color: '#DC2626' }}>*</span>}
                </label>
                <input
                  className="input"
                  placeholder={type === 'DELIVERY' ? 'e.g. Rahul Sharma' : `${dict.pos.customerName} (optional)`}
                  value={customerName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setCustomerName(val);
                    if (customerErrors.customerName) {
                      if (type === 'DELIVERY' && !val.trim()) {
                        setCustomerErrors((prev) => ({ ...prev, customerName: 'Customer name is required for home delivery.' }));
                      } else {
                        setCustomerErrors((prev) => {
                          const copy = { ...prev };
                          delete copy.customerName;
                          return copy;
                        });
                      }
                    }
                  }}
                  onBlur={() => {
                    if (type === 'DELIVERY' && !customerName.trim()) {
                      setCustomerErrors((prev) => ({ ...prev, customerName: 'Customer name is required for home delivery.' }));
                    }
                  }}
                  aria-invalid={!!customerErrors.customerName}
                  style={{
                    borderColor: customerErrors.customerName ? '#DC2626' : undefined,
                    boxShadow: customerErrors.customerName ? '0 0 0 1px #DC2626' : undefined,
                  }}
                />
                {customerErrors.customerName && (
                  <span style={{ color: '#DC2626', fontSize: '0.72rem', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '3px' }}>
                    <AlertCircle size={11} /> {customerErrors.customerName}
                  </span>
                )}
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" style={{ fontSize: 12 }}>
                  {dict.pos.customerPhone} {type === 'DELIVERY' && <span style={{ color: '#DC2626' }}>*</span>}
                </label>
                <input
                  className="input"
                  placeholder={type === 'DELIVERY' ? 'e.g. 9876543210' : `${dict.pos.customerPhone} (optional)`}
                  value={customerPhone}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
                    setCustomerPhone(digits);
                    if (customerErrors.customerPhone) {
                      if (type === 'DELIVERY' && !digits) {
                        setCustomerErrors((prev) => ({ ...prev, customerPhone: '10-digit phone number is required for delivery.' }));
                      } else if (digits && (digits.length !== 10 || !/^[6-9]\d{9}$/.test(digits))) {
                        setCustomerErrors((prev) => ({ ...prev, customerPhone: 'Enter a valid 10-digit mobile number.' }));
                      } else {
                        setCustomerErrors((prev) => {
                          const copy = { ...prev };
                          delete copy.customerPhone;
                          return copy;
                        });
                      }
                    }
                  }}
                  onBlur={() => {
                    const digits = customerPhone.trim().replace(/\D/g, '');
                    if (type === 'DELIVERY') {
                      if (!digits) {
                        setCustomerErrors((prev) => ({ ...prev, customerPhone: '10-digit phone number is required for delivery.' }));
                      } else if (digits.length !== 10 || !/^[6-9]\d{9}$/.test(digits)) {
                        setCustomerErrors((prev) => ({ ...prev, customerPhone: 'Enter a valid 10-digit mobile number.' }));
                      }
                    } else if (digits && (digits.length !== 10 || !/^[6-9]\d{9}$/.test(digits))) {
                      setCustomerErrors((prev) => ({ ...prev, customerPhone: 'Enter a valid 10-digit mobile number.' }));
                    }
                  }}
                  aria-invalid={!!customerErrors.customerPhone}
                  style={{
                    borderColor: customerErrors.customerPhone ? '#DC2626' : undefined,
                    boxShadow: customerErrors.customerPhone ? '0 0 0 1px #DC2626' : undefined,
                  }}
                />
                {customerErrors.customerPhone && (
                  <span style={{ color: '#DC2626', fontSize: '0.72rem', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '3px' }}>
                    <AlertCircle size={11} /> {customerErrors.customerPhone}
                  </span>
                )}
              </div>
              {type === 'DELIVERY' && (
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ fontSize: 12 }}>
                    {dict.pos.deliveryAddress} <span style={{ color: '#DC2626' }}>*</span>
                  </label>
                  <input
                    className="input"
                    placeholder="Street / Flat / Area"
                    value={deliveryAddress}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDeliveryAddress(val);
                      if (customerErrors.deliveryAddress) {
                        if (!val.trim()) {
                          setCustomerErrors((prev) => ({ ...prev, deliveryAddress: 'Delivery address is required.' }));
                        } else {
                          setCustomerErrors((prev) => {
                            const copy = { ...prev };
                            delete copy.deliveryAddress;
                            return copy;
                          });
                        }
                      }
                    }}
                    onBlur={() => {
                      if (!deliveryAddress.trim()) {
                        setCustomerErrors((prev) => ({ ...prev, deliveryAddress: 'Delivery address is required.' }));
                      }
                    }}
                    aria-invalid={!!customerErrors.deliveryAddress}
                    style={{
                      borderColor: customerErrors.deliveryAddress ? '#DC2626' : undefined,
                      boxShadow: customerErrors.deliveryAddress ? '0 0 0 1px #DC2626' : undefined,
                    }}
                  />
                  {customerErrors.deliveryAddress && (
                    <span style={{ color: '#DC2626', fontSize: '0.72rem', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '3px' }}>
                      <AlertCircle size={11} /> {customerErrors.deliveryAddress}
                    </span>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Running Order Status Banner */}
          {runningOrder && (
            <div
              style={{
                padding: '10px 14px',
                background: '#FAF0E4',
                borderRadius: 9,
                marginBottom: 12,
                fontSize: 13,
                border: '1px solid #E8CFB8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <b>{runningOrder.orderNumber}</b> ·{' '}
                {type === 'TAKEAWAY'
                  ? 'Takeaway Order'
                  : type === 'DELIVERY'
                  ? `Delivery Order${runningOrder.customerName ? ` (${runningOrder.customerName})` : ''}`
                  : `Table ${runningOrder.tableNumber || selectedTable?.tableNumber}`}{' '}
                · {runningOrder.kotIds?.length || 1} KOT(s) sent
              </div>
              <span
                style={{
                  fontSize: 11,
                  background: '#FAF0E4', border: '1px solid #E8CFB8',
                  color: '#8C5B3D',
                  padding: '2px 8px',
                  borderRadius: 999,
                  fontWeight: 700,
                }}
              >
                Active Order
              </span>
            </div>
          )}

          {/* Menu Search */}
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 12 }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <Search
                size={16}
                style={{ position: 'absolute', left: 10, top: 14, color: '#94a3b8' }}
              />
              <input
                ref={searchInputRef}
                className="input"
                style={{ paddingLeft: 34 }}
                placeholder={dict.pos.searchPlaceholder}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          </div>

          {/* Category Filter Pills - Contained with horizontal scroll */}
          <div
            style={{
              display: 'flex',
              gap: 6,
              overflowX: 'auto',
              marginBottom: 14,
              paddingBottom: 4,
              maxWidth: '100%',
              width: '100%',
              boxSizing: 'border-box',
            }}
          >
            {categories.map((c) => (
              <button
                key={c}
                className={`btn btn-sm ${category === c ? 'btn-cafe' : 'btn-outline'}`}
                onClick={() => setCategory(c)}
                style={{ whiteSpace: 'nowrap' }}
              >
                {c === 'ALL' ? dict.pos.allCategories : translateDbText(c, language)}
              </button>
            ))}
          </div>

          {/* Menu Items Grid - Cards with Direct Add & Customization */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 180px), 1fr))',
              gap: '12px',
              width: '100%',
            }}
          >
            {filtered.map((item) => {
              const hasCustomizations = getItemCustomizations(item).length > 0;
              return (
                <div
                  key={item.id}
                  onClick={() => {
                    if (item.available) {
                      addDirect(item);
                    }
                  }}
                  className="cafe-pos-item-card"
                  aria-label={`${item.itemName}, ${money(item.price)}, ${item.available ? 'In Stock' : 'Sold Out'}`}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    textAlign: 'left',
                    background: '#FFFFFF',
                    border: '1px solid var(--border-default, #EEDFCF)',
                    borderRadius: '10px',
                    padding: '12px',
                    cursor: item.available ? 'pointer' : 'not-allowed',
                    opacity: item.available ? 1 : 0.65,
                    boxShadow: '0 1px 2px rgba(15, 15, 15, 0.04)',
                    transition: 'all 0.15s ease',
                    width: '100%',
                    boxSizing: 'border-box',
                    outline: 'none',
                    userSelect: 'none',
                  }}
                >
                  <div style={{ width: '100%', textAlign: 'left' }}>
                    {/* Item Image Thumbnail */}
                    <div
                      style={{
                        width: '100%',
                        height: '115px',
                        borderRadius: '8px',
                        overflow: 'hidden',
                        marginBottom: '10px',
                        backgroundColor: '#F7F7F5',
                        position: 'relative',
                        border: '1px solid #EEDFCF',
                      }}
                    >
                      <img
                        src={getItemImage(item)}
                        alt={item.itemName}
                        loading="lazy"
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          filter: !item.available ? 'grayscale(85%) opacity(0.65)' : 'none',
                          transition: 'transform 0.2s ease',
                        }}
                      />
                      {/* Stock Pill Badge */}
                      <span
                        style={{
                          position: 'absolute',
                          top: '6px',
                          right: '6px',
                          fontSize: '0.68rem',
                          fontWeight: 600,
                          padding: '2px 8px',
                          borderRadius: '4px',
                          backgroundColor: item.available ? 'rgba(255, 255, 255, 0.96)' : 'rgba(254, 226, 226, 0.96)',
                          color: item.available ? '#166534' : '#991B1B',
                          border: item.available ? '1px solid #BBF7D0' : '1px solid #FECACA',
                          boxShadow: '0 1px 2px rgba(0, 0, 0, 0.08)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                      >
                        {item.available && (
                          <span style={{ width: 5, height: 5, borderRadius: '50%', backgroundColor: '#16A34A', display: 'inline-block' }} />
                        )}
                        {item.available ? (dict.pos.inStock || 'In Stock') : (dict.pos.soldOut || 'Sold Out')}
                      </span>
                    </div>

                    {/* Category & Veg Indicator Row */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 6,
                        marginBottom: 4,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        {/* Indian FSSAI Veg / Non-Veg Indicator */}
                        <div
                          style={{
                            width: 14,
                            height: 14,
                            borderRadius: 2,
                            background: '#FFFFFF',
                            border: `1.5px solid ${item.vegetarian ? '#16A34A' : '#DC2626'}`,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                            boxShadow: '0 1px 2px rgba(0,0,0,0.06)',
                          }}
                          title={item.vegetarian ? 'Vegetarian' : 'Non-Vegetarian'}
                        >
                          <div
                            style={{
                              width: 5,
                              height: 5,
                              borderRadius: '50%',
                              background: item.vegetarian ? '#16A34A' : '#DC2626',
                            }}
                          />
                        </div>

                        {/* Category Name */}
                        <span
                          style={{
                            fontSize: '0.70rem',
                            fontWeight: 600,
                            color: 'var(--text-secondary, #7B6252)',
                            textTransform: 'uppercase',
                            letterSpacing: '0.04em',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            maxWidth: '110px',
                          }}
                        >
                          {translateDbText(item.categoryName, language)}
                        </span>
                      </div>

                      {/* Prep Time */}
                      {item.preparationTimeMins > 0 && (
                        <span style={{ fontSize: '0.70rem', color: 'var(--text-secondary, #7B6252)', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                          <span>⏱</span>
                          <span>{item.preparationTimeMins}m</span>
                        </span>
                      )}
                    </div>

                    {/* Dish Title (Left-aligned, crisp hierarchy) */}
                    <div
                      style={{
                        fontWeight: 700,
                        fontSize: '0.92rem',
                        color: item.available ? 'var(--text-primary, #332218)' : 'var(--text-muted, #9B9A97)',
                        lineHeight: 1.3,
                        marginBottom: 4,
                        textAlign: 'left',
                      }}
                    >
                      {translateDbText(item.itemName, language)}
                    </div>

                    {/* Description (Left-aligned, clean line clamp) */}
                    {item.description ? (
                      <div
                        style={{
                          color: 'var(--text-secondary, #7B6252)',
                          fontSize: '0.75rem',
                          lineHeight: 1.35,
                          overflow: 'hidden',
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          marginBottom: 8,
                          textAlign: 'left',
                          minHeight: '30px',
                        }}
                      >
                        {translateDbText(item.description, language)}
                      </div>
                    ) : (
                      <div style={{ minHeight: '30px', marginBottom: 8 }} />
                    )}

                    {/* Customizable Badge */}
                    {hasCustomizations && (
                      <div style={{ marginBottom: 8, textAlign: 'left' }}>
                        <span
                          style={{
                            fontSize: '0.68rem',
                            fontWeight: 600,
                            padding: '2px 7px',
                            borderRadius: 4,
                            backgroundColor: '#FEF3C7',
                            color: '#B45309',
                            border: '1px solid #FDE68A',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                          }}
                        >
                          <Sparkles size={11} color="#B45309" /> {dict.pos.customizable || 'Customizable'}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Bottom Area: Price & Action Buttons (Add before Customize) */}
                  <div
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '6px',
                      paddingTop: '8px',
                      borderTop: '1px solid var(--border-subtle, #FAF0E4)',
                      marginTop: 'auto',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '0.95rem',
                        fontWeight: 700,
                        color: item.available ? 'var(--text-primary, #332218)' : 'var(--text-muted, #9B9A97)',
                        whiteSpace: 'nowrap',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {money(item.price)}
                    </span>

                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      {/* 1. Add Button (Default Variant) */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (item.available) {
                            addDirect(item);
                          }
                        }}
                        disabled={!item.available}
                        title={`Add ${item.itemName} with standard default variant`}
                        style={{
                          fontSize: '0.74rem',
                          fontWeight: 650,
                          padding: '4px 8px',
                          borderRadius: '6px',
                          backgroundColor: item.available ? 'var(--primary, #C18553)' : '#FAF0E4',
                          color: item.available ? '#FFFFFF' : 'var(--text-muted, #9B9A97)',
                          border: item.available ? '1px solid var(--primary, #C18553)' : '1px solid var(--border-subtle, #FAF0E4)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '3px',
                          whiteSpace: 'nowrap',
                          cursor: item.available ? 'pointer' : 'not-allowed',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        <Plus size={12} strokeWidth={2.4} />
                        <span>{dict.common?.add || 'Add'}</span>
                      </button>

                      {/* 2. Customize Button (if item has options) */}
                      {hasCustomizations && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (item.available) {
                              setCustomizingItem(item);
                            }
                          }}
                          disabled={!item.available}
                          title={`Customize ${item.itemName} options`}
                          style={{
                            fontSize: '0.72rem',
                            fontWeight: 600,
                            padding: '4px 7px',
                            borderRadius: '6px',
                            backgroundColor: '#F8FAFC',
                            color: '#C18553',
                            border: '1px solid #CBD5E1',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '3px',
                            whiteSpace: 'nowrap',
                            cursor: item.available ? 'pointer' : 'not-allowed',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          <SlidersHorizontal size={11} strokeWidth={2.2} />
                          <span>{dict.pos.customize || 'Custom'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
            {filtered.length === 0 && (
              <div
                style={{
                  gridColumn: '1 / -1',
                  textAlign: 'center',
                  padding: '48px 20px',
                  background: '#F8FAFC',
                  borderRadius: 14,
                  border: '1.5px dashed #CBD5E1',
                }}
              >
                <ShoppingBag size={32} style={{ margin: '0 auto 10px', opacity: 0.4 }} />
                <strong style={{ display: 'block', fontSize: '0.98rem', color: '#0F172A', marginBottom: 4 }}>
                  No Menu Items Found
                </strong>
                <p style={{ margin: 0, fontSize: '0.84rem', color: '#64748B' }}>
                  No dishes match the selected category or search filter.
                </p>
              </div>
            )}
          </div>
        </section>
        )}

        {/* Right Column: Sticky Cart for Desktop View */}
        {!isNarrow && (
          <section
            className="card"
            style={{
              padding: '20px',
              minWidth: 0,
              maxWidth: '100%',
              boxSizing: 'border-box',
              position: 'sticky',
              top: '84px',
            }}
          >
            {renderCartPanel(false)}
          </section>
        )}
      </div>

      {/* Floating Sticky Order Bar for Tablet & Mobile (Click opens smooth Slide-over Drawer) */}
      {isNarrow && currentItems.length > 0 && (
        <div
          className={`livepos-floating-bar ${isCartBumping ? 'livepos-cart-bump' : ''}`}
          style={{
            position: 'sticky',
            bottom: '12px',
            left: 0,
            right: 0,
            backgroundColor: '#332218',
            color: '#FFFFFF',
            borderRadius: '14px',
            padding: '12px 18px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.3)',
            zIndex: 50,
            marginTop: '12px',
            cursor: 'pointer',
          }}
          onClick={() => setIsCartDrawerOpen(true)}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '8px',
                backgroundColor: 'rgba(255, 255, 255, 0.12)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ShoppingBag size={18} color="#C18553" className={isCartBumping ? 'livepos-cart-bump' : ''} />
            </div>
            <div>
              <div style={{ fontSize: '0.76rem', color: '#DEC3AA', fontWeight: 600 }}>
                {dict.pos.activeOrder || 'Active Order'}
              </div>
              <div style={{ fontSize: '1.02rem', fontWeight: 800 }}>
                {currentItems.length} {dict.common?.items || 'items'} · {money(total)}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsCartDrawerOpen(true);
            }}
            style={{
              background: 'var(--primary, #C18553)',
              border: 'none',
              color: '#FFFFFF',
              borderRadius: '8px',
              padding: '9px 16px',
              fontWeight: 700,
              fontSize: '0.84rem',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: '0 2px 8px rgba(51, 102, 204, 0.4)',
            }}
          >
            <span>{dict.pos.reviewAndSettle || 'Review & Settle'}</span>
            <ArrowRight size={14} />
          </button>
        </div>
      )}

      {/* Slide-over Cart Drawer Component */}
      {isCartDrawerOpen && (
        <div
          className="livepos-drawer-backdrop"
          onClick={() => setIsCartDrawerOpen(false)}
        >
          <div
            className="livepos-drawer-sheet"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="livepos-drawer-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ShoppingBag size={18} color="#C18553" className={isCartBumping ? 'livepos-cart-bump' : ''} />
                <h2 style={{ margin: 0, fontSize: 17, fontWeight: 750, color: '#22201D' }}>
                  {dict.pos.cartTitle} {type === 'TAKEAWAY' ? `(${dict.pos.takeaway})` : type === 'DELIVERY' ? `(${dict.pos.delivery})` : selectedTable ? `(${selectedTable.tableNumber})` : ''}
                </h2>
                <span
                  className={`livepos-badge-status ${isCartBumping ? 'livepos-badge-pop' : ''}`}
                  style={{ fontSize: 11, padding: '2px 7px', borderRadius: 999 }}
                >
                  {currentItems.length}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsCartDrawerOpen(false)}
                className="livepos-drawer-close-btn"
                aria-label="Close cart drawer"
              >
                <X size={16} />
              </button>
            </div>
            <div className="livepos-drawer-body">
              {renderCartPanel(true)}
            </div>
          </div>
        </div>
      )}



      {/* Item Customization Modal */}
      {customizingItem && (
        <ItemCustomizationModal
          item={customizingItem}
          isOpen={Boolean(customizingItem)}
          onClose={() => setCustomizingItem(null)}
          onAddToCart={handleAddCustomizedItem}
        />
      )}

      {/* Settle Bill Modal (Direct in Live POS) with Admin Discount */}
      <Modal
        isOpen={isSettleModalOpen}
        onClose={() => setIsSettleModalOpen(false)}
        maxWidth="640px"
        title={
          settleBill
            ? `${dict.pos.settleModalTitle} · ${
                settleBill.tableNumber ? `Table ${settleBill.tableNumber}` : settleBill.orderType || 'Order'
              }`
            : dict.pos.settleModalTitle
        }
      >
        {settleBill && computedSettleBill && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Bill Summary Banner */}
            <div
              style={{
                background: '#F8FAFC',
                border: '1px solid #E2E8F0',
                borderRadius: '12px',
                padding: '14px 16px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '10px',
                  borderBottom: '1px solid #E2E8F0',
                  paddingBottom: '8px',
                }}
              >
                <div>
                  <span style={{ fontWeight: 800, color: 'var(--text-primary, #332218)', fontSize: '1rem' }}>
                    {dict.pos.invoice || "Invoice"} {settleBill.billNumber}
                  </span>
                  <span style={{ fontSize: '0.8rem', color: '#64748B', marginLeft: '8px' }}>
                    {dict.pos.orderNumber || 'Order'} #{settleBill.orderNumber}
                  </span>
                </div>
                <span
                  style={{
                    backgroundColor: '#ECFDF5',
                    color: '#065F46',
                    padding: '2px 10px',
                    borderRadius: '20px',
                    fontSize: '0.74rem',
                    fontWeight: 750,
                    border: '1px solid #A7F3D0',
                  }}
                >
                  {settleBill.orderType || (settleBill.tableNumber ? 'DINE-IN' : 'TAKEAWAY')}
                </span>
              </div>

              {/* Items Compact List */}
              <div
                style={{
                  maxHeight: '130px',
                  overflowY: 'auto',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px',
                  marginBottom: '10px',
                  paddingRight: '4px',
                }}
              >
                {settleBill.items?.map((item, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.8rem',
                      color: '#334155',
                    }}
                  >
                    <span>
                      {item.quantity}× {translateDbText(item.itemName, language)}
                    </span>
                    <span style={{ fontWeight: 600 }}>₹{item.totalPrice?.toFixed(2)}</span>
                  </div>
                ))}
              </div>

              {/* Totals Breakdown */}
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px',
                  fontSize: '0.84rem',
                  borderTop: '1px dashed #CBD5E1',
                  paddingTop: '8px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748B' }}>
                  <span>{dict.pos.subtotal || 'Subtotal'} ({settleBill.items?.length || 0} {dict.common?.items || 'items'}):</span>
                  <span>₹{computedSettleBill.subtotal.toFixed(2)}</span>
                </div>

                {computedSettleBill.discountAmount > 0 && (
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      color: '#B91C1C',
                      fontWeight: 750,
                      backgroundColor: '#FEF2F2',
                      padding: '2px 6px',
                      borderRadius: '4px',
                    }}
                  >
                    <span>
                      {dict.pos.discount || 'Discount'} {computedSettleBill.discountPercentage ? `(${computedSettleBill.discountPercentage}%)` : ''}
                      {discountReason ? ` · ${discountReason}` : ''}:
                    </span>
                    <span>- ₹{computedSettleBill.discountAmount.toFixed(2)}</span>
                  </div>
                )}

                {computedSettleBill.discountAmount > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748B', fontSize: '0.78rem' }}>
                    <span>{dict.pos.taxableBase || 'Net Taxable Base'}:</span>
                    <span>₹{computedSettleBill.taxable.toFixed(2)}</span>
                  </div>
                )}

                {computedSettleBill.gstRate > 0 && (
                  <>
                    {settleBill.igstAmount && settleBill.igstAmount > 0 ? (
                      <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748B' }}>
                        <span>IGST ({computedSettleBill.gstRate}%):</span>
                        <span>₹{computedSettleBill.gstAmount.toFixed(2)}</span>
                      </div>
                    ) : (
                      <>
                        <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748B', fontSize: '0.8rem' }}>
                          <span>CGST ({(computedSettleBill.gstRate / 2).toFixed(1)}%):</span>
                          <span>₹{(computedSettleBill.gstAmount / 2).toFixed(2)}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748B', fontSize: '0.8rem' }}>
                          <span>SGST ({(computedSettleBill.gstRate / 2).toFixed(1)}%):</span>
                          <span>₹{(computedSettleBill.gstAmount / 2).toFixed(2)}</span>
                        </div>
                      </>
                    )}
                  </>
                )}

                {computedSettleBill.serviceChargeAmount > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748B' }}>
                    <span>Service Charge ({computedSettleBill.serviceChargeRate}%):</span>
                    <span>₹{computedSettleBill.serviceChargeAmount.toFixed(2)}</span>
                  </div>
                )}

                {computedSettleBill.roundOff !== 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748B' }}>
                    <span>{dict.pos.roundOff || 'Round Off'}:</span>
                    <span>₹{computedSettleBill.roundOff.toFixed(2)}</span>
                  </div>
                )}

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontWeight: 900,
                    fontSize: '1.25rem',
                    color: 'var(--text-primary, #332218)',
                    borderTop: '1px dashed #CBD5E1',
                    paddingTop: '8px',
                    marginTop: '4px',
                  }}
                >
                  <span>{dict.pos.grandTotal || 'Grand Total Due'}:</span>
                  <span>₹{computedSettleBill.grandTotal.toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Special Discount Manager (Admin / Cashier) */}
            <div
              style={{
                background: '#FFFBEB',
                border: '1.5px solid #FDE68A',
                borderRadius: '12px',
                padding: '14px 16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Tag size={16} color="#B45309" />
                  <span style={{ fontWeight: 800, fontSize: '0.88rem', color: '#92400E' }}>
                    Special Discount / Concession
                  </span>
                </div>
                {computedSettleBill.discountAmount > 0 && (
                  <span
                    style={{
                      background: '#FEF3C7',
                      color: '#92400E',
                      fontSize: '0.74rem',
                      fontWeight: 800,
                      padding: '2px 8px',
                      borderRadius: '20px',
                      border: '1px solid #FCD34D',
                    }}
                  >
                    - ₹{computedSettleBill.discountAmount.toFixed(2)} Saved
                  </span>
                )}
              </div>

              {/* Discount Mode Switcher + Value Input */}
              <div style={{ display: 'grid', gridTemplateColumns: '160px 1fr', gap: '10px' }}>
                <div
                  style={{
                    display: 'flex',
                    background: '#FEF3C7',
                    padding: '3px',
                    borderRadius: '8px',
                    border: '1px solid #FDE68A',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setDiscountType('PERCENT')}
                    style={{
                      flex: 1,
                      border: 'none',
                      padding: '6px',
                      borderRadius: '6px',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      background: discountType === 'PERCENT' ? '#FFFFFF' : 'transparent',
                      color: discountType === 'PERCENT' ? '#92400E' : '#78350F',
                      boxShadow: discountType === 'PERCENT' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
                    }}
                  >
                    % Percent
                  </button>
                  <button
                    type="button"
                    onClick={() => setDiscountType('FLAT')}
                    style={{
                      flex: 1,
                      border: 'none',
                      padding: '6px',
                      borderRadius: '6px',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      background: discountType === 'FLAT' ? '#FFFFFF' : 'transparent',
                      color: discountType === 'FLAT' ? '#92400E' : '#78350F',
                      boxShadow: discountType === 'FLAT' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
                    }}
                  >
                    ₹ Flat Off
                  </button>
                </div>

                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <span
                    style={{
                      position: 'absolute',
                      left: '10px',
                      fontWeight: 800,
                      fontSize: '0.85rem',
                      color: '#92400E',
                    }}
                  >
                    {discountType === 'PERCENT' ? '%' : '₹'}
                  </span>
                  <input
                    type="number"
                    min="0"
                    max={discountType === 'PERCENT' ? 100 : settleBill.subtotal}
                    value={discountValue}
                    onChange={(e) => {
                      const raw = e.target.value;
                      const v = raw === '' ? '' : Math.max(0, Number(raw));
                      setDiscountValue(v);
                      if (v !== '') {
                        const dNum = Number(v);
                        if (discountType === 'PERCENT' && (dNum < 0 || dNum > 100)) {
                          setSettleErrors((prev) => ({ ...prev, discount: 'Discount percentage must be between 0% and 100%.' }));
                        } else if (discountType === 'FLAT' && (dNum < 0 || dNum > settleBill.subtotal)) {
                          setSettleErrors((prev) => ({ ...prev, discount: `Flat discount cannot exceed subtotal (₹${settleBill.subtotal.toFixed(2)}).` }));
                        } else {
                          setSettleErrors((prev) => {
                            const c = { ...prev };
                            delete c.discount;
                            return c;
                          });
                        }
                      } else {
                        setSettleErrors((prev) => {
                          const c = { ...prev };
                          delete c.discount;
                          return c;
                        });
                      }
                    }}
                    placeholder={discountType === 'PERCENT' ? 'e.g. 10 (10%)' : 'e.g. 50 (₹50 off)'}
                    className="input"
                    aria-invalid={!!settleErrors.discount}
                    style={{
                      paddingLeft: '28px',
                      fontWeight: 700,
                      background: '#FFFFFF',
                      borderColor: settleErrors.discount ? '#DC2626' : '#FCD34D',
                    }}
                  />
                </div>
                {settleErrors.discount && (
                  <span style={{ color: '#DC2626', fontSize: '0.75rem', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <AlertCircle size={12} /> {settleErrors.discount}
                  </span>
                )}
              </div>

              {/* Quick Preset Buttons */}
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#B45309' }}>Quick:</span>
                {discountType === 'PERCENT'
                  ? [5, 10, 15, 20].map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setDiscountValue(p)}
                        className="btn btn-sm"
                        style={{
                          fontSize: '0.72rem',
                          padding: '2px 8px',
                          borderRadius: '6px',
                          background: discountValue === p ? '#92400E' : '#FFFFFF',
                          color: discountValue === p ? '#FFFFFF' : '#92400E',
                          border: '1px solid #FCD34D',
                          fontWeight: 700,
                        }}
                      >
                        {p}%
                      </button>
                    ))
                  : [25, 50, 100, 200].map((a) => (
                      <button
                        key={a}
                        type="button"
                        onClick={() => setDiscountValue(a)}
                        className="btn btn-sm"
                        style={{
                          fontSize: '0.72rem',
                          padding: '2px 8px',
                          borderRadius: '6px',
                          background: discountValue === a ? '#92400E' : '#FFFFFF',
                          color: discountValue === a ? '#FFFFFF' : '#92400E',
                          border: '1px solid #FCD34D',
                          fontWeight: 700,
                        }}
                      >
                        ₹{a}
                      </button>
                    ))}
                {discountValue !== '' && Number(discountValue) > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setDiscountValue('');
                      setDiscountReason('');
                    }}
                    className="btn btn-sm"
                    style={{
                      fontSize: '0.72rem',
                      padding: '2px 8px',
                      borderRadius: '6px',
                      background: '#FEF2F2',
                      color: '#DC2626',
                      border: '1px solid #FECACA',
                      fontWeight: 700,
                    }}
                  >
                    Clear
                  </button>
                )}
              </div>

              {/* Discount Reason / Remarks */}
              <input
                type="text"
                value={discountReason}
                onChange={(e) => setDiscountReason(e.target.value)}
                placeholder="Reason (optional, e.g. Staff Courtesy, Loyal Guest, Festival Promo)"
                className="input"
                style={{
                  fontSize: '0.78rem',
                  padding: '6px 10px',
                  background: '#FFFFFF',
                  borderColor: '#FDE68A',
                }}
              />
            </div>

            {/* Payment Method Selector */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <label className="form-label" style={{ fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Tag size={16} color="var(--primary, #C18553)" />
                  {dict.pos.paymentMethod || 'Select Payment Method'} *
                </label>
                <span style={{ fontSize: '0.74rem', color: '#64748B' }}>
                  Active in Settings
                </span>
              </div>

              {availablePaymentMethods.length === 0 ? (
                <div style={{ color: '#EF4444', fontSize: '0.85rem', padding: '12px', background: '#FEF2F2', borderRadius: '8px', border: '1px solid #FECACA' }}>
                  No payment method tags are active in Cafe Settings. Please enable at least one tag in Settings.
                </div>
              ) : (
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '10px',
                    padding: '6px 0',
                  }}
                  role="radiogroup"
                  aria-label="Payment Method Selection"
                >
                  {availablePaymentMethods.map((m) => {
                    const isSelected = selectedPaymentMethod === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => setSelectedPaymentMethod(m.id)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '8px',
                          padding: '10px 18px',
                          borderRadius: '999px',
                          fontSize: '0.9rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          transition: 'all 0.18s cubic-bezier(0.4, 0, 0.2, 1)',
                          border: isSelected
                            ? '2px solid var(--primary, #C18553)'
                            : '1.5px solid var(--border-subtle, #CBD5E1)',
                          background: isSelected
                            ? 'var(--primary, #C18553)'
                            : '#FFFFFF',
                          color: isSelected ? '#FFFFFF' : 'var(--text-main, #1E293B)',
                          boxShadow: isSelected
                            ? '0 4px 12px rgba(9, 51, 29, 0.28)'
                            : '0 1px 2px rgba(0,0,0,0.03)',
                          transform: isSelected ? 'scale(1.03)' : 'scale(1)',
                        }}
                      >
                        {m.icon}
                        <span>{m.label}</span>
                        {isSelected && <Check size={15} strokeWidth={3} />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Cash Tendered & Change Return if Cash */}
            {selectedPaymentMethod === 'CASH' && (
              <div
                style={{
                  background: '#F0FDF4',
                  border: '1px solid #A7F3D0',
                  borderRadius: '10px',
                  padding: '12px 14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label style={{ fontSize: '0.82rem', fontWeight: 750, color: '#065F46' }}>
                    Cash Tendered by Customer
                  </label>
                  {Number(tenderedAmount || 0) >= computedSettleBill.grandTotal && (
                    <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#047857' }}>
                      Change to Return: ₹{(Number(tenderedAmount) - computedSettleBill.grandTotal).toFixed(2)}
                    </span>
                  )}
                </div>

                <div style={{ display: 'flex', gap: '8px' }}>
                  <div style={{ position: 'relative', flex: 1 }}>
                    <span style={{ position: 'absolute', left: '10px', top: '9px', fontWeight: 700, color: '#64748B' }}>
                      ₹
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      className="input"
                      value={tenderedAmount}
                      onChange={(e) => {
                        const raw = e.target.value;
                        setTenderedAmount(raw);
                        if (raw !== '') {
                          const tenderedNum = Number(raw);
                          if (isNaN(tenderedNum) || tenderedNum < computedSettleBill.grandTotal) {
                            setSettleErrors((prev) => ({
                              ...prev,
                              tenderedAmount: `Tendered cash (₹${(tenderedNum || 0).toFixed(2)}) is less than total due (₹${computedSettleBill.grandTotal.toFixed(2)}).`,
                            }));
                          } else {
                            setSettleErrors((prev) => {
                              const c = { ...prev };
                              delete c.tenderedAmount;
                              return c;
                            });
                          }
                        } else {
                          setSettleErrors((prev) => {
                            const c = { ...prev };
                            delete c.tenderedAmount;
                            return c;
                          });
                        }
                      }}
                      placeholder={String(computedSettleBill.grandTotal)}
                      aria-invalid={!!settleErrors.tenderedAmount}
                      style={{
                        paddingLeft: '26px',
                        fontWeight: 750,
                        background: '#FFFFFF',
                        borderColor: settleErrors.tenderedAmount ? '#DC2626' : undefined,
                        boxShadow: settleErrors.tenderedAmount ? '0 0 0 1px #DC2626' : undefined,
                      }}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setTenderedAmount(String(computedSettleBill.grandTotal));
                      if (settleErrors.tenderedAmount) {
                        setSettleErrors((prev) => {
                          const c = { ...prev };
                          delete c.tenderedAmount;
                          return c;
                        });
                      }
                    }}
                    className="btn btn-sm"
                    style={{ fontSize: '0.78rem', background: '#DCFCE7', color: '#166534', border: '1px solid #86EFAC', fontWeight: 750 }}
                  >
                    Exact
                  </button>
                </div>

                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '2px' }}>
                  {[100, 200, 500, 2000].map((denom) => (
                    <button
                      key={denom}
                      type="button"
                      onClick={() => {
                        setTenderedAmount(String(denom));
                        if (settleErrors.tenderedAmount && denom >= computedSettleBill.grandTotal) {
                          setSettleErrors((prev) => {
                            const c = { ...prev };
                            delete c.tenderedAmount;
                            return c;
                          });
                        }
                      }}
                      className="btn btn-sm"
                      style={{
                        fontSize: '0.75rem',
                        padding: '2px 8px',
                        background: '#FFFFFF',
                        border: '1px solid #A7F3D0',
                        color: '#065F46',
                        borderRadius: '6px',
                        fontWeight: 700,
                      }}
                    >
                      +₹{denom}
                    </button>
                  ))}
                </div>

                {settleErrors.tenderedAmount && (
                  <span style={{ color: '#DC2626', fontSize: '0.75rem', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <AlertCircle size={12} /> {settleErrors.tenderedAmount}
                  </span>
                )}
              </div>
            )}

            {/* UPI QR Scanner box */}
            {selectedPaymentMethod === 'UPI' && (
              <div
                style={{
                  background: '#F0F9FF',
                  border: '1.5px solid #BAE6FD',
                  borderRadius: '10px',
                  padding: '14px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '10px',
                  textAlign: 'center',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#8C5B3D', fontWeight: 750, fontSize: '0.88rem' }}>
                  <QrCode size={18} />
                  <span>Scan Counter QR Standee</span>
                </div>

                <div
                  style={{
                    background: '#FFFFFF',
                    padding: '8px',
                    borderRadius: '8px',
                    border: '1px solid #DEC3AA',
                    boxShadow: '0 2px 6px rgba(51, 34, 24, 0.08)',
                  }}
                >
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=130x130&data=${encodeURIComponent(
                      `upi://pay?pa=${settings?.upiId || 'cafe@okaxis'}&pn=${encodeURIComponent(settings?.restaurantName || 'Cafe')}&am=${computedSettleBill.grandTotal.toFixed(2)}&cu=INR`
                    )}`}
                    alt="Counter UPI QR"
                    width={130}
                    height={130}
                    style={{ display: 'block' }}
                  />
                </div>

                <div style={{ fontSize: '0.82rem', color: '#332218' }}>
                  <div>Pay Amount: <strong style={{ fontSize: '1rem', color: '#C18553' }}>₹{computedSettleBill.grandTotal.toFixed(2)}</strong></div>
                  <div style={{ color: '#64748B', fontSize: '0.74rem', marginTop: '2px' }}>UPI ID: {settings?.upiId || 'cafe@okaxis'}</div>
                </div>

                <div style={{ width: '100%', marginTop: '2px' }}>
                  <input
                    type="text"
                    className="input"
                    value={transactionRef}
                    onChange={(e) => setTransactionRef(e.target.value)}
                    placeholder="UPI Ref / UTR (Optional, e.g. 403928...)"
                    style={{ fontSize: '0.82rem', background: '#FFFFFF' }}
                  />
                </div>
              </div>
            )}

            {/* Auto Free Table Option */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '4px 2px' }}>
              <input
                type="checkbox"
                id="autoFreeTableToggle"
                checked={autoFreeTable}
                onChange={(e) => setAutoFreeTable(e.target.checked)}
                style={{ width: '16px', height: '16px', accentColor: '#2B1B14', cursor: 'pointer' }}
              />
              <label htmlFor="autoFreeTableToggle" style={{ fontSize: '0.82rem', fontWeight: 650, color: '#475569', cursor: 'pointer' }}>
                Free table immediately on settlement (Skip cleaning step)
              </label>
            </div>

            {/* Modal Actions */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                borderTop: '1px solid #E2E8F0',
                paddingTop: '14px',
                marginTop: '6px',
              }}
            >
              <button
                type="button"
                onClick={() => setIsSettleModalOpen(false)}
                className="btn btn-secondary"
                style={{ fontSize: '0.85rem' }}
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleConfirmSettlement}
                disabled={isSettling}
                className="btn btn-cafe"
                style={{
                  fontSize: '0.88rem',
                  fontWeight: 750,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '9px 20px',
                }}
              >
                <Check size={16} />
                <span>
                  {isSettling ? 'Processing...' : `Confirm & Settle ₹${computedSettleBill.grandTotal.toFixed(2)}`}
                </span>
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Official Tax Invoice & Receipt Modal */}
      <Modal
        isOpen={isReceiptModalOpen}
        onClose={() => setIsReceiptModalOpen(false)}
        maxWidth="520px"
        overlayClassName="receipt-print-overlay"
        title={dict.pos.officialTaxInvoice}
      >
        {settledBill && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', color: '#1E293B' }}>
            <div
              id="printable-receipt"
              className="printable-content receipt-copy-instance"
              style={{
                border: '1px solid #CBD5E1',
                borderRadius: '8px',
                padding: '20px',
                background: '#FFFFFF',
                boxShadow: 'inset 0 0 10px rgba(0,0,0,0.02)',
              }}
            >
              {/* Cafe Branding Header */}
              <div style={{ textAlign: 'center', borderBottom: '1px dashed #94A3B8', paddingBottom: '12px' }}>
                {settings?.logo && (
                  <img
                    src={settings.logo}
                    alt={settings?.restaurantName || 'Cafe Logo'}
                    style={{ maxHeight: '48px', maxWidth: '140px', objectFit: 'contain', margin: '0 auto 8px auto', display: 'block' }}
                  />
                )}
                <h2 style={{ fontSize: '1.25rem', fontWeight: 900, margin: '0 0 4px 0', letterSpacing: '-0.01em', textTransform: 'uppercase' }}>
                  {settings?.restaurantName || 'AJALKAR CAFE & BISTRO'}
                </h2>
                {settings?.receiptHeader && (
                  <div style={{ fontSize: '0.8rem', color: '#64748B', fontWeight: 600, marginTop: '2px', marginBottom: '4px' }}>
                    {settings.receiptHeader}
                  </div>
                )}
                {settings?.showAddressContact !== false && (
                  <>
                    <div style={{ fontSize: '0.78rem', color: '#64748B' }}>
                      {settings?.address || 'Main High Street, Pune'}{settings?.pin ? ` - ${settings.pin}` : ''}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#64748B' }}>
                      Ph: {settings?.phone || '9876543210'}{settings?.email ? ` • Email: ${settings.email}` : ''}
                    </div>
                  </>
                )}
                {settings?.showGstin !== false && (settings?.gst || settings?.gstNumber) && (
                  <div style={{ fontSize: '0.78rem', color: '#334155', fontWeight: 700, marginTop: '2px' }}>
                    GSTIN: {settings?.gst || settings?.gstNumber}
                  </div>
                )}
              </div>

              {/* Bill & Order Details */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  padding: '10px 0',
                  fontSize: '0.8rem',
                  borderBottom: '1px dashed #94A3B8',
                }}
              >
                <div>
                  <div><strong>Invoice:</strong> {settledBill.billNumber}</div>
                  <div><strong>Order:</strong> #{settledBill.orderNumber}</div>
                  <div><strong>Type:</strong> {settledBill.orderType || (settledBill.tableNumber ? 'DINE-IN' : 'TAKEAWAY')}</div>
                  {settledBill.tableNumber && (
                    <div><strong>Table:</strong> Table {settledBill.tableNumber}</div>
                  )}
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div><strong>Date:</strong> {new Date(settledBill.createdAt || Date.now()).toLocaleDateString()}</div>
                  <div><strong>Time:</strong> {new Date(settledBill.createdAt || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                  <div><strong>Customer:</strong> {settledBill.customerName || 'Guest'}</div>
                  {settledBill.customerPhone && (
                    <div><strong>Phone:</strong> {settledBill.customerPhone}</div>
                  )}
                </div>
              </div>

              {/* Items Table */}
              <div style={{ padding: '12px 0', borderBottom: '1px dashed #94A3B8' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '0.82rem', marginBottom: '8px' }}>
                  <span>ITEM</span>
                  <span>QTY × PRICE</span>
                  <span style={{ textAlign: 'right' }}>TOTAL</span>
                </div>
                {settledBill.items?.map((item, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.8rem',
                      marginBottom: '6px',
                    }}
                  >
                    <span style={{ flex: 1.5 }}>{item.itemName}</span>
                    <span style={{ flex: 1, textAlign: 'center', color: '#64748B' }}>
                      {item.quantity} × ₹{item.unitPrice}
                    </span>
                    <span style={{ fontWeight: 600, textAlign: 'right', minWidth: '60px' }}>
                      ₹{item.totalPrice?.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Financial Calculation Breakdown with Discount Row */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.82rem', padding: '10px 0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Subtotal:</span>
                  <span>₹{settledBill.subtotal?.toFixed(2)}</span>
                </div>

                {/* Prominent Discount Row on Receipt */}
                {settledBill.discountAmount > 0 && (
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      color: '#B91C1C',
                      fontWeight: 700,
                      backgroundColor: '#FEF2F2',
                      padding: '2px 6px',
                      borderRadius: '4px',
                      margin: '2px 0',
                    }}
                  >
                    <span>
                      Discount {settledBill.discountPercentage ? `(${settledBill.discountPercentage}%)` : ''}
                      {settledBill.discountReason ? ` - ${settledBill.discountReason}` : ''}:
                    </span>
                    <span>- ₹{settledBill.discountAmount?.toFixed(2)}</span>
                  </div>
                )}

                {settledBill.discountAmount > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748B', fontSize: '0.78rem' }}>
                    <span>Net Taxable Base:</span>
                    <span>₹{Math.max(0, settledBill.subtotal - settledBill.discountAmount).toFixed(2)}</span>
                  </div>
                )}

                {settings?.showTaxBreakdown !== false && (settledBill.gstRate > 0 || (settledBill.gstAmount && settledBill.gstAmount > 0)) && (
                  settings?.splitGst !== false ? (
                    <>
                      <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748B' }}>
                        <span>CGST ({settings?.cgstRate !== undefined ? settings.cgstRate : (settledBill.gstRate ? settledBill.gstRate / 2 : 2.5)}%):</span>
                        <span>₹{(settledBill.gstAmount ? (settledBill.gstAmount / 2).toFixed(2) : '0.00')}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748B' }}>
                        <span>SGST ({settings?.sgstRate !== undefined ? settings.sgstRate : (settledBill.gstRate ? settledBill.gstRate / 2 : 2.5)}%):</span>
                        <span>₹{(settledBill.gstAmount ? (settledBill.gstAmount / 2).toFixed(2) : '0.00')}</span>
                      </div>
                    </>
                  ) : (
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748B' }}>
                      <span>GST ({settledBill.gstRate}%):</span>
                      <span>₹{Number(settledBill.gstAmount || 0).toFixed(2)}</span>
                    </div>
                  )
                )}

                {settledBill.serviceChargeAmount > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748B' }}>
                    <span>Service Charge ({settledBill.serviceChargeRate}%):</span>
                    <span>₹{settledBill.serviceChargeAmount?.toFixed(2)}</span>
                  </div>
                )}

                {settledBill.roundOff !== 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748B' }}>
                    <span>Round-Off:</span>
                    <span>{(settledBill.roundOff || 0) >= 0 ? '+' : ''}₹{settledBill.roundOff?.toFixed(2)}</span>
                  </div>
                )}

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontWeight: 900,
                    fontSize: '1.15rem',
                    color: '#0F172A',
                    borderTop: '1px dashed #94A3B8',
                    paddingTop: '8px',
                    marginTop: '4px',
                  }}
                >
                  <span>GRAND TOTAL PAID:</span>
                  <span>₹{settledBill.grandTotal?.toFixed(2)}</span>
                </div>
              </div>

              {/* Payment Details */}
              <div
                style={{
                  borderTop: '1px solid #E2E8F0',
                  paddingTop: '8px',
                  fontSize: '0.78rem',
                  color: '#475569',
                  background: '#F8FAFC',
                  padding: '10px',
                  borderRadius: '6px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span><strong>Payment Method:</strong> {settledPayment?.paymentMethod || settledBill.paymentMethod || 'CASH'}</span>
                  <span style={{ color: '#059669', fontWeight: 800 }}>SUCCESS</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span><strong>Amount Paid:</strong></span>
                  <span style={{ fontWeight: 700 }}>₹{(settledPayment?.amount ?? settledBill.grandTotal)?.toFixed(2)}</span>
                </div>
                {settledPayment?.paymentMethod === 'CASH' && settledPayment?.tenderedAmount !== undefined && (
                  <>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Cash Tendered:</span>
                      <span>₹{settledPayment.tenderedAmount?.toFixed(2)}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#059669', fontWeight: 700 }}>
                      <span>Change Returned:</span>
                      <span>₹{(settledPayment.changeAmount ?? Math.max(0, settledPayment.tenderedAmount - settledPayment.amount))?.toFixed(2)}</span>
                    </div>
                  </>
                )}
                {settledPayment?.transactionRef && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem', color: '#64748B' }}>
                    <span>Ref / Auth:</span>
                    <span>{settledPayment.transactionRef}</span>
                  </div>
                )}
              </div>

              {/* Receipt Footer Message */}
              {settings?.receiptFooter && (
                <div style={{ textAlign: 'center', fontSize: '0.78rem', color: '#64748B', borderTop: '1px dashed #94A3B8', marginTop: '12px', paddingTop: '10px' }}>
                  {settings.receiptFooter}
                </div>
              )}
            </div>

            {/* Receipt Modal Actions */}
            <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setIsReceiptModalOpen(false)}
                className="btn btn-secondary"
                style={{ fontSize: '0.84rem' }}
              >
                Close & Take Next Order
              </button>

              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={handleShareReceiptPdf}
                  className="btn btn-secondary"
                  style={{
                    fontSize: '0.84rem',
                    fontWeight: 650,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                  title="Share Receipt as PDF via WhatsApp / System Share"
                >
                  <Share2 size={16} />
                  <span>Share PDF</span>
                </button>

                <button
                  type="button"
                  onClick={handleBrowserPrint}
                  className="btn btn-secondary"
                  style={{
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                  title="Open standard browser print dialog"
                >
                  <Printer size={15} />
                  <span>Browser Dialog</span>
                </button>

                <button
                  type="button"
                  onClick={handleDirectHardwarePrint}
                  disabled={isPrintingDirect}
                  className="btn btn-primary"
                  style={{
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    background: '#16A34A',
                    borderColor: '#16A34A',
                    color: '#FFFFFF',
                  }}
                  title="Direct 1-Click print to physical thermal printer"
                >
                  <Zap size={15} />
                  <span>{isPrintingDirect ? 'Printing...' : 'Direct Thermal Print'}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* KOT Thermal Slip Modal (matching Printer Setup Receipt Preview) */}
      <Modal
        isOpen={Boolean(selectedKotForPreview)}
        onClose={() => setSelectedKotForPreview(null)}
        maxWidth="460px"
        overlayClassName="kot-print-overlay"
        title={selectedKotForPreview ? `KOT Ticket · ${selectedKotForPreview.kotNumber}` : 'Kitchen Order Ticket'}
      >
        {selectedKotForPreview && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', color: '#1E293B' }}>
            <div
              id="printable-kot"
              className="printable-content"
              style={{
                width: '100%',
                maxWidth: settings?.paperWidth === '58mm' ? '280px' : '360px',
                margin: '0 auto',
                background: '#FFFDF9',
                border: '1.5px dashed #C18553',
                borderRadius: '8px',
                padding: settings?.paperWidth === '58mm' ? '14px 10px' : '18px 16px',
                boxShadow: '0 4px 16px rgba(193, 133, 83, 0.10)',
                fontFamily: "'Courier New', Courier, monospace",
                fontSize: settings?.paperWidth === '58mm' ? '0.74rem' : '0.82rem',
                lineHeight: 1.35,
              }}
            >
              {/* KOT Header */}
              <div style={{ textAlign: 'center', marginBottom: '8px' }}>
                <div style={{ fontWeight: 900, fontSize: settings?.paperWidth === '58mm' ? '0.96rem' : '1.08rem', textTransform: 'uppercase', letterSpacing: '0.04em', color: '#1E293B' }}>
                  {settings?.restaurantName || 'CAFE & BISTRO'}
                </div>
                <div
                  style={{
                    display: 'inline-block',
                    fontWeight: 900,
                    fontSize: settings?.paperWidth === '58mm' ? '0.76rem' : '0.84rem',
                    background: '#1E293B',
                    color: '#FFFFFF',
                    padding: '2px 8px',
                    borderRadius: '4px',
                    marginTop: '4px',
                    letterSpacing: '0.06em',
                  }}
                >
                  KITCHEN ORDER TICKET
                </div>
              </div>

              <div style={{ borderTop: '1px dashed #94A3B8', margin: '8px 0' }} />

              {/* Table & KOT Meta */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 900 }}>
                <span style={{ fontSize: settings?.paperWidth === '58mm' ? '0.84rem' : '0.92rem', color: '#0F172A' }}>
                  {selectedKotForPreview.tableNumber ? `TABLE: ${selectedKotForPreview.tableNumber}` : (selectedKotForPreview.orderType || 'TAKEAWAY')}
                </span>
                <span style={{ color: '#C18553', fontSize: settings?.paperWidth === '58mm' ? '0.88rem' : '0.96rem' }}>
                  {selectedKotForPreview.kotNumber}
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: '#64748B', marginTop: '3px' }}>
                <span>Order #{selectedKotForPreview.orderNumber}</span>
                <span>{selectedKotForPreview.createdAt ? new Date(selectedKotForPreview.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              </div>

              {selectedKotForPreview.customerName && (
                <div style={{ fontSize: '0.74rem', color: '#334155', marginTop: '2px' }}>
                  Guest: {selectedKotForPreview.customerName} {selectedKotForPreview.customerPhone ? `(${selectedKotForPreview.customerPhone})` : ''}
                </div>
              )}

              <div style={{ borderTop: '1px dashed #94A3B8', margin: '8px 0' }} />

              {/* Items Table */}
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: '0.74rem', color: '#475569' }}>
                <span>ITEM NAME</span>
                <span>QTY</span>
              </div>
              <div style={{ borderTop: '1px dashed #CBD5E1', margin: '4px 0 6px 0' }} />

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {selectedKotForPreview.items?.map((item, idx) => (
                  <div key={idx} style={{ borderBottom: idx < (selectedKotForPreview.items?.length || 0) - 1 ? '1px dotted #E2E8F0' : 'none', paddingBottom: '4px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <span style={{ fontWeight: 800, color: '#0F172A' }}>
                        {item.itemName}
                      </span>
                      <span style={{ fontWeight: 900, whiteSpace: 'nowrap', marginLeft: '8px', color: '#0F172A' }}>
                        x{item.quantity}
                      </span>
                    </div>
                    {item.variant && (
                      <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '1px' }}>
                        • {item.variant}
                      </div>
                    )}
                    {item.notes && (
                      <div style={{ fontSize: '0.72rem', color: '#C2410C', fontWeight: 700, fontStyle: 'italic', marginTop: '1px' }}>
                        Note: {item.notes}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {selectedKotForPreview.notes && (
                <div style={{ marginTop: '8px', padding: '6px', background: '#FEF3C7', border: '1px solid #FDE68A', borderRadius: '4px', fontSize: '0.75rem', color: '#92400E', fontWeight: 600 }}>
                  Kitchen Note: {selectedKotForPreview.notes}
                </div>
              )}

              <div style={{ borderTop: '1px dashed #94A3B8', margin: '10px 0 6px' }} />

              <div style={{ textAlign: 'center', fontSize: '0.68rem', color: '#64748B', fontStyle: 'italic' }}>
                *** KITCHEN PRODUCTION TICKET ***
              </div>
              <div style={{ textAlign: 'center', fontSize: '0.64rem', color: '#94A3B8', marginTop: '2px' }}>
                Device: {settings?.kotPrinterDevice || settings?.receiptPrinter || 'Thermal Spooler'} ({settings?.paperWidth || '80mm'})
              </div>
            </div>

            {/* Modal Action Controls */}
            <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px', flexWrap: 'wrap', gap: '8px' }}>
              <button
                type="button"
                onClick={() => setSelectedKotForPreview(null)}
                className="btn btn-secondary"
                style={{ fontSize: '0.84rem' }}
              >
                Close
              </button>

              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <button
                  type="button"
                  onClick={handleBrowserKotPrint}
                  className="btn btn-secondary"
                  style={{
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                  title="Open standard browser print dialog"
                >
                  <Printer size={15} />
                  <span>Browser Print</span>
                </button>

                <button
                  type="button"
                  onClick={() => handlePrintKotThermal(selectedKotForPreview)}
                  disabled={isPrintingKotHardware}
                  className="btn btn-cafe"
                  style={{
                    fontSize: '0.84rem',
                    fontWeight: 750,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    background: '#C18553',
                    borderColor: '#A86D3E',
                    color: '#FFFFFF',
                  }}
                  title="Direct print to configured thermal kitchen printer"
                >
                  <Printer size={15} />
                  <span>{isPrintingKotHardware ? 'Printing...' : 'Direct Thermal Print'}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>

    </div>
  );
};

      
export default LivePOS;
