import React, { useEffect, useMemo, useState, useRef } from 'react';
import { cafeService } from '../services/cafeService';
import { useRealTimeSync } from '../services/realTimeSyncService';
import { useAuth } from '../context/AuthContext';
import { CafeMenuItem, CafeGstRate, CafeHsnCode } from '../types';
import { Modal } from '../common/Modal';
import { useToast } from '../context/ToastContext';
import {
  Coffee,
  Plus,
  Clock,
  Edit3,
  Trash2,
  RefreshCw,
  Sparkles,
  SlidersHorizontal,
  Layers,
  Check,
  X,
  Eye, EyeOff,
  Tag,
  AlertTriangle,
  UploadCloud,
  ChevronDown,
} from 'lucide-react';
import { useCafeLanguage } from './useCafeLanguage';
import { translateDbText } from './dbTranslate';
import { useTenant } from '../hooks/useTenant';
import {
  CafePageHeader,
  CafeAlertBanner,
  CafeBadge,
  CafeTable,
  CafeSearchBar,
  CafeTableColumn,
} from './components';
import {
  CustomizationGroup,
  CustomizationOption,
  getItemCustomizations,
  saveItemCustomizations,
  removeItemCustomizations,
  COFFEE_PRESETS,
  FOOD_PRESETS,
  BAKERY_PRESETS,
  GENERIC_PRESETS,
  getDefaultPresetsForCategory,
} from './customizationConfig';
import './CafeMenuManagement.css';

export const STANDARD_CAFE_CATEGORIES: string[] = [
  'Coffee',
  'Tea & Beverages',
  'Sandwiches & Burgers',
  'Sides & Snacks',
  'Pizzas & Pastas',
  'Bakery & Pastries',
  'Desserts',
];

export const normalizeCafeCategory = (categoryName?: string): string => {
  if (!categoryName) return 'Coffee';
  const trimmed = categoryName.trim();
  const lower = trimmed.toLowerCase();
  if (lower === 'hot coffee' || lower === 'cold coffee' || lower === 'coffee') {
    return 'Coffee';
  }
  if (lower === 'tea' || lower === 'chai' || lower === 'beverage' || lower === 'beverages' || lower === 'tea & beverages') {
    return 'Tea & Beverages';
  }
  if (lower === 'sandwich' || lower === 'sandwiches' || lower === 'burger' || lower === 'burgers' || lower === 'sandwiches & burgers') {
    return 'Sandwiches & Burgers';
  }
  if (lower === 'sides' || lower === 'snacks' || lower === 'sides & snacks') {
    return 'Sides & Snacks';
  }
  if (lower === 'pizza' || lower === 'pizzas' || lower === 'pasta' || lower === 'pastas' || lower === 'main course' || lower === 'pizzas & pastas') {
    return 'Pizzas & Pastas';
  }
  if (lower === 'bakery' || lower === 'pastry' || lower === 'pastries' || lower === 'bakery & pastries') {
    return 'Bakery & Pastries';
  }
  if (lower === 'dessert' || lower === 'desserts') {
    return 'Desserts';
  }
  return trimmed;
};

const CATEGORY_FALLBACK_IMAGES: Record<string, string> = {
  'Coffee': 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=500&q=80',
  'Hot Coffee': 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=500&q=80',
  'Cold Coffee': 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=500&q=80',
  'Tea & Beverages': 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=500&q=80',
  'Tea': 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=500&q=80',
  'Sides & Snacks': 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=500&q=80',
  'Sides': 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=500&q=80',
  'Sandwiches & Burgers': 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=500&q=80',
  'Sandwich': 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=500&q=80',
  'Bakery & Pastries': 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=500&q=80',
  'Bakery': 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=500&q=80',
  'Desserts': 'https://images.unsplash.com/photo-1564355808539-22fda35bed7e?w=500&q=80',
  'Pizzas & Pastas': 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=500&q=80',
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

  const normCat = normalizeCafeCategory(item.categoryName);
  return CATEGORY_FALLBACK_IMAGES[normCat] || CATEGORY_FALLBACK_IMAGES[item.categoryName] || 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=500&q=80';
};

interface ItemFormData {
  businessId: number;
  categoryName: string;
  itemName: string;
  description: string;
  price: number;
  vegetarian: boolean;
  preparationTimeMins: number;
  available: boolean;
  image: string;
  hsnCode?: string;
  hsnDescription?: string;
  taxRate?: number;
  taxPreference?: 'TAXABLE' | 'EXEMPT' | 'NIL_RATED' | 'NON_GST' | string;
  taxInclusive?: boolean;
}

const emptyItem: ItemFormData = {
  businessId: 1,
  categoryName: 'Coffee',
  itemName: '',
  description: '',
  price: 180,
  vegetarian: true,
  preparationTimeMins: 5,
  available: true,
  image: '',
  hsnCode: '996331',
  hsnDescription: 'Restaurant and food service',
  taxRate: 5,
  taxPreference: 'TAXABLE',
  taxInclusive: false,
};

export const CafeMenuManagement: React.FC = () => {
  const { language, t: dict } = useCafeLanguage();
  const businessId = useTenant();
  const { user, selectedBranchId } = useAuth();
  const effectiveBranchId = useMemo(() => {
    if (selectedBranchId != null) return Number(selectedBranchId);
    if (user?.branchId != null) return Number(user.branchId);
    return undefined;
  }, [user?.branchId, selectedBranchId]);

  const [menuItems, setMenuItems] = useState<CafeMenuItem[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<CafeMenuItem | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [itemForm, setItemForm] = useState<ItemFormData>(emptyItem);
  const [backendConnected, setBackendConnected] = useState<boolean>(true);
  const [backendError, setBackendError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const { showToast } = useToast();

  // Modal Sub-tabs: 'details' vs 'variants'
  const [modalTab, setModalTab] = useState<'details' | 'variants'>('details');

  // Customization & Variants Editor State
  const [hasCustomizations, setHasCustomizations] = useState<boolean>(false);
  const [customizationGroups, setCustomizationGroups] = useState<CustomizationGroup[]>([]);

  // GST & HSN Master Data
  const [availableGstRates, setAvailableGstRates] = useState<CafeGstRate[]>([]);
  const [availableHsnCodes, setAvailableHsnCodes] = useState<CafeHsnCode[]>([]);

  // Validation State
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  // Dropdown open states for Add / Edit Menu Item modal
  const [isCategoryOpen, setIsCategoryOpen] = useState<boolean>(false);
  const [isHsnOpen, setIsHsnOpen] = useState<boolean>(false);
  const categoryDropdownRef = useRef<HTMLDivElement>(null);
  const hsnDropdownRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Close custom dropdowns on click outside
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (categoryDropdownRef.current && !categoryDropdownRef.current.contains(e.target as Node)) {
        setIsCategoryOpen(false);
      }
      if (hsnDropdownRef.current && !hsnDropdownRef.current.contains(e.target as Node)) {
        setIsHsnOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('error', 'Please upload an image file (PNG, JPG, WEBP).');
      return;
    }

    if (file.size > 3 * 1024 * 1024) {
      showToast('error', 'Image size should be less than 3MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      setItemForm((prev) => ({ ...prev, image: dataUrl }));
      setFormErrors((prev) => {
        const copy = { ...prev };
        delete copy.image;
        return copy;
      });
      showToast('success', `Photo attached: ${file.name}`);
    };
    reader.readAsDataURL(file);
  };

  const validateItemForm = (data: ItemFormData) => {
    const errs: Record<string, string> = {};
    const trimmedName = (data.itemName || '').trim();
    if (!trimmedName) {
      errs.itemName = 'Dish / Beverage name is required.';
    } else if (trimmedName.length < 2) {
      errs.itemName = 'Item name must be at least 2 characters.';
    } else if (trimmedName.length > 100) {
      errs.itemName = 'Item name cannot exceed 100 characters.';
    }

    const trimmedCat = (data.categoryName || '').trim();
    if (!trimmedCat) {
      errs.categoryName = 'Category selection or name is required.';
    }

    const priceNum = Number(data.price);
    if (data.price === undefined || data.price === null || isNaN(priceNum)) {
      errs.price = 'Base selling price is required.';
    } else if (priceNum <= 0) {
      errs.price = 'Base selling price must be greater than ₹0.';
    } else if (priceNum > 100000) {
      errs.price = 'Base price cannot exceed ₹1,00,000.';
    }

    const prepNum = Number(data.preparationTimeMins);
    if (data.preparationTimeMins !== undefined && data.preparationTimeMins !== null) {
      if (isNaN(prepNum) || prepNum < 0) {
        errs.preparationTimeMins = 'Preparation time cannot be negative.';
      } else if (prepNum > 180) {
        errs.preparationTimeMins = 'Preparation time cannot exceed 180 minutes.';
      }
    }

    if (data.hsnCode && data.hsnCode.trim()) {
      if (!/^\d{4,8}$/.test(data.hsnCode.trim())) {
        errs.hsnCode = 'HSN/SAC code must be between 4 and 8 digits.';
      }
    }

    if (data.image && data.image.trim()) {
      const imgTrim = data.image.trim();
      if (!/^https?:\/\/.+/i.test(imgTrim) && !imgTrim.startsWith('/')) {
        errs.image = 'Enter a valid image URL starting with http(s):// or a root path.';
      }
    }

    return errs;
  };

  const validateCustomizations = (groups: CustomizationGroup[]) => {
    const errs: string[] = [];
    if (groups.length === 0) {
      errs.push('Please add at least one customization group or turn off variants.');
    }
    groups.forEach((g, gIdx) => {
      if (!g.name.trim()) {
        errs.push(`Group #${gIdx + 1} requires a title (e.g. Size, Milk Option).`);
      }
      const validOpts = g.options.filter((o) => o.name.trim().length > 0);
      if (validOpts.length === 0) {
        errs.push(`Group "${g.name || `#${gIdx + 1}`}" must contain at least one valid option.`);
      }
      g.options.forEach((o) => {
        if (Number(o.price) < 0) {
          errs.push(`Option "${o.name}" cannot have a negative price.`);
        }
      });
    });
    return errs;
  };

  const loadMenu = async (): Promise<boolean> => {
    try {
      const [items, rates, hsns] = await Promise.all([
        cafeService.getMenuItems(businessId, undefined, effectiveBranchId),
        cafeService.getTaxRates().catch(() => []),
        cafeService.getHsnCodes().catch(() => []),
      ]);
      const normalizedItems = (Array.isArray(items) ? items : []).map((item) => ({
        ...item,
        categoryName: normalizeCafeCategory(item.categoryName),
      }));
      setMenuItems(normalizedItems);
      if (Array.isArray(rates) && rates.length > 0) setAvailableGstRates(rates);
      if (Array.isArray(hsns) && hsns.length > 0) setAvailableHsnCodes(hsns);
      setBackendConnected(true);
      setBackendError(null);
      return true;
    } catch (err: any) {
      console.error('Failed to load menu items from backend:', err);
      const msg = err?.message || 'Backend server is not reachable on http://localhost:8080/api.';
      setBackendConnected(false);
      setBackendError(msg);
      setMenuItems([]);
      showToast('error', 'Backend disconnected! ' + msg);
      return false;
    } finally {
      setIsRefreshing(false);
    }
  };

  // Real-time synchronization when Admin updates menu items
  useRealTimeSync(
    ['MENU_UPDATED'],
    (event) => {
      if (!event.branchId || !effectiveBranchId || Number(event.branchId) === Number(effectiveBranchId)) {
        loadMenu();
        showToast('info', 'Central menu catalog updated in real-time');
      }
    },
    [effectiveBranchId, businessId]
  );

  const isRefreshingRef = useRef<boolean>(false);

  const handleRefresh = async () => {
    if (isRefreshing || isRefreshingRef.current) return;
    isRefreshingRef.current = true;
    setIsRefreshing(true);
    try {
      const ok = await loadMenu();
      if (ok) {
        showToast('success', 'Menu catalog refreshed');
      } else {
        showToast('warning', backendError || 'Loaded cached menu items (backend unreachable)');
      }
    } catch (err: any) {
      console.error('Failed to refresh menu items', err);
      showToast('error', err?.message || 'Failed to refresh menu items');
    } finally {
      setIsRefreshing(false);
      isRefreshingRef.current = false;
    }
  };

  useEffect(() => {
    loadMenu();
    const refresh = () => loadMenu();
    window.addEventListener('cafe_data_updated', refresh);
    return () => window.removeEventListener('cafe_data_updated', refresh);
  }, []);

  const categories = useMemo(() => {
    const list = Array.from(new Set(menuItems.map((i) => normalizeCafeCategory(i.categoryName)))).filter(Boolean);
    return Array.from(new Set([...STANDARD_CAFE_CATEGORIES, ...list]));
  }, [menuItems]);

  const openCreate = () => {
    setEditingId(null);
    const defCat = 'Coffee';
    setItemForm({ ...emptyItem, categoryName: defCat });
    const defaultPresets = getDefaultPresetsForCategory(defCat);
    setCustomizationGroups(defaultPresets);
    setHasCustomizations(false);
    setModalTab('details');
    setFormErrors({});
    setTouched({});
    setIsModalOpen(true);
  };

  const openEdit = (item: CafeMenuItem) => {
    setEditingId(item.id);
    const normCat = normalizeCafeCategory(item.categoryName);
    setItemForm({
      businessId: item.businessId,
      categoryName: normCat,
      itemName: item.itemName,
      description: item.description || '',
      price: item.price,
      vegetarian: item.vegetarian,
      preparationTimeMins: item.preparationTimeMins,
      available: item.available,
      image: item.image || '',
      hsnCode: item.hsnCode || '996331',
      hsnDescription: item.hsnDescription || '',
      taxRate: item.taxRate !== undefined ? item.taxRate : 5,
      taxPreference: item.taxPreference || 'TAXABLE',
      taxInclusive: item.taxInclusive ?? false,
    });

    const existing = getItemCustomizations(item);
    if (existing && existing.length > 0) {
      setCustomizationGroups(JSON.parse(JSON.stringify(existing)));
      setHasCustomizations(true);
    } else {
      const defaultPresets = getDefaultPresetsForCategory(normCat);
      setCustomizationGroups(defaultPresets);
      setHasCustomizations(false);
    }

    setModalTab('details');
    setFormErrors({});
    setTouched({});
    setIsModalOpen(true);
  };

  // Group Management Handlers
  const handleAddGroup = () => {
    const newGroup: CustomizationGroup = {
      id: `group-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      name: 'New Customization Group',
      type: 'single',
      required: false,
      options: [
        { id: `opt-${Date.now()}-1`, name: 'Option 1', price: 0 },
        { id: `opt-${Date.now()}-2`, name: 'Option 2', price: 30 },
      ],
    };
    setCustomizationGroups((prev) => [...prev, newGroup]);
  };

  const handleRemoveGroup = (groupId: string) => {
    setCustomizationGroups((prev) => prev.filter((g) => g.id !== groupId));
  };

  const handleUpdateGroupName = (groupId: string, name: string) => {
    setCustomizationGroups((prev) =>
      prev.map((g) => (g.id === groupId ? { ...g, name } : g))
    );
  };

  const handleUpdateGroupType = (groupId: string, type: 'single' | 'multiple') => {
    setCustomizationGroups((prev) =>
      prev.map((g) => (g.id === groupId ? { ...g, type } : g))
    );
  };

  const handleUpdateGroupRequired = (groupId: string, required: boolean) => {
    setCustomizationGroups((prev) =>
      prev.map((g) => (g.id === groupId ? { ...g, required } : g))
    );
  };

  // Option Handlers
  const handleAddOption = (groupId: string) => {
    const newOpt: CustomizationOption = {
      id: `opt-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      name: '',
      price: 0,
    };
    setCustomizationGroups((prev) =>
      prev.map((g) => (g.id === groupId ? { ...g, options: [...g.options, newOpt] } : g))
    );
  };

  const handleUpdateOption = (
    groupId: string,
    optionId: string,
    updates: Partial<CustomizationOption>
  ) => {
    setCustomizationGroups((prev) =>
      prev.map((g) =>
        g.id === groupId
          ? {
              ...g,
              options: g.options.map((o) => (o.id === optionId ? { ...o, ...updates } : o)),
            }
          : g
      )
    );
  };

  const handleRemoveOption = (groupId: string, optionId: string) => {
    setCustomizationGroups((prev) =>
      prev.map((g) =>
        g.id === groupId ? { ...g, options: g.options.filter((o) => o.id !== optionId) } : g
      )
    );
  };

  // Quick Preset Loader
  const handleApplyPreset = (presetType: 'coffee' | 'food' | 'bakery' | 'generic' | 'clear') => {
    if (presetType === 'coffee') {
      setCustomizationGroups(JSON.parse(JSON.stringify(COFFEE_PRESETS)));
      setHasCustomizations(true);
      showToast('info', 'Loaded Coffee & Beverage Variant Presets');
    } else if (presetType === 'food') {
      setCustomizationGroups(JSON.parse(JSON.stringify(FOOD_PRESETS)));
      setHasCustomizations(true);
      showToast('info', 'Loaded Food, Bread & Toppings Presets');
    } else if (presetType === 'bakery') {
      setCustomizationGroups(JSON.parse(JSON.stringify(BAKERY_PRESETS)));
      setHasCustomizations(true);
      showToast('info', 'Loaded Bakery & Dessert Presets');
    } else if (presetType === 'generic') {
      setCustomizationGroups(JSON.parse(JSON.stringify(GENERIC_PRESETS)));
      setHasCustomizations(true);
      showToast('info', 'Loaded Standard Size & Add-ons Presets');
    } else if (presetType === 'clear') {
      setCustomizationGroups([]);
      setHasCustomizations(false);
      showToast('info', 'Cleared all customization groups');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    // 1. Validate Form Details
    const errors = validateItemForm(itemForm);
    setTouched({
      itemName: true,
      categoryName: true,
      price: true,
      preparationTimeMins: true,
      hsnCode: true,
      image: true,
    });

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      setModalTab('details');
      const firstError = Object.values(errors)[0];
      showToast('error', firstError || 'Please correct the highlighted errors before saving.');
      return;
    }

    // 2. Validate Customizations if enabled
    if (hasCustomizations) {
      const custErrors = validateCustomizations(customizationGroups);
      if (custErrors.length > 0) {
        setModalTab('variants');
        showToast('error', custErrors[0]);
        return;
      }
    }

    // Clear errors
    setFormErrors({});

    // Clean groups: remove empty options
    const cleanedGroups = hasCustomizations
      ? customizationGroups
          .map((g) => ({
            ...g,
            name: g.name.trim(),
            options: g.options
              .filter((o) => o.name.trim().length > 0)
              .map((o) => ({ ...o, name: o.name.trim(), price: Number(o.price) || 0 })),
          }))
          .filter((g) => g.name.length > 0 && g.options.length > 0)
      : [];

    const finalCategory = normalizeCafeCategory(itemForm.categoryName);
    const payload = {
      ...itemForm,
      businessId,
      branchId: effectiveBranchId || (user?.branchId ? Number(user.branchId) : 1),
      itemName: itemForm.itemName.trim(),
      categoryName: finalCategory,
      price: Number(itemForm.price),
      preparationTimeMins: Number(itemForm.preparationTimeMins) || 0,
      customizations: cleanedGroups,
    };

    try {
      if (editingId !== null) {
        await cafeService.updateMenuItem(editingId, payload);
        if (hasCustomizations) {
          saveItemCustomizations(editingId, cleanedGroups);
        } else {
          removeItemCustomizations(editingId);
        }
        showToast('success', 'Menu item & variants updated successfully');
      } else {
        const created = await cafeService.createMenuItem(payload);
        if (hasCustomizations && created?.id) {
          saveItemCustomizations(created.id, cleanedGroups);
        }
        showToast('success', 'Menu item added to catalog with variants');
      }
      setIsModalOpen(false);
      await loadMenu();
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to save menu item');
    }
  };

  const handleToggleAvailability = async (id: number, currentAvailable: boolean) => {
    try {
      await cafeService.updateAvailability(id, !currentAvailable);
      showToast('success', `Item marked as ${!currentAvailable ? 'Available' : 'Sold Out'}`);
      await loadMenu();
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to update availability');
    }
  };

  const handleDeleteMenuItem = async () => {
    if (!itemToDelete) return;
    try {
      setIsDeleting(true);
      await cafeService.deleteMenuItem(itemToDelete.id);
      showToast('success', `Item "${itemToDelete.itemName}" deleted successfully`);
      setItemToDelete(null);
      await loadMenu();
      window.dispatchEvent(new Event('cafe_data_updated'));
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to delete menu item');
    } finally {
      setIsDeleting(false);
    }
  };

  const filteredMenuItems = useMemo(() => {
    if (!searchQuery.trim()) return menuItems;
    const q = searchQuery.toLowerCase();
    return menuItems.filter(
      (item) =>
        item.itemName?.toLowerCase().includes(q) ||
        item.categoryName?.toLowerCase().includes(q) ||
        item.description?.toLowerCase().includes(q) ||
        item.hsnCode?.toLowerCase().includes(q)
    );
  }, [menuItems, searchQuery]);

  const columns: CafeTableColumn<CafeMenuItem>[] = [
    {
      header: 'ITEM & DETAILS',
      accessor: 'itemName',
      sortable: true,
      render: (row: CafeMenuItem) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              position: 'relative',
              width: '44px',
              height: '44px',
              borderRadius: '8px',
              overflow: 'hidden',
              flexShrink: 0,
              background: '#F7F7F5',
              border: '1px solid #EEDFCF',
            }}
          >
            <img
              src={getItemImage(row)}
              alt={row.itemName}
              onError={(e) => {
                e.currentTarget.src =
                  'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=500&q=80';
              }}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
            {/* Indian FSSAI Veg / Non-Veg Indicator Symbol */}
            <div
              style={{
                position: 'absolute',
                top: 3,
                left: 3,
                width: 14,
                height: 14,
                borderRadius: 2,
                backgroundColor: 'rgba(255, 255, 255, 0.95)',
                border: `1.5px solid ${row.vegetarian ? '#16A34A' : '#DC2626'}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 1px 2px rgba(0,0,0,0.12)',
              }}
              title={row.vegetarian ? 'Vegetarian' : 'Non-Vegetarian'}
            >
              <div
                style={{
                  width: 5,
                  height: 5,
                  borderRadius: '50%',
                  backgroundColor: row.vegetarian ? '#16A34A' : '#DC2626',
                }}
              />
            </div>
          </div>
          <div>
            <div style={{ fontWeight: 600, fontSize: '0.92rem', color: 'var(--text-primary, #332218)', lineHeight: 1.3 }}>
              {translateDbText(row.itemName, language)}
            </div>
            <div
              style={{
                fontSize: '0.78rem',
                color: 'var(--text-secondary, #7B6252)',
                maxWidth: '240px',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                marginTop: '2px',
              }}
              title={row.description}
            >
              {translateDbText(row.description, language) || 'No description provided'}
            </div>
          </div>
        </div>
      ),
    },
    {
      header: 'CATEGORY',
      sortable: true,
      sortKey: 'categoryName',
      render: (row: CafeMenuItem) => (
        <span style={{ fontSize: '0.88rem', color: 'var(--text-primary, #332218)', fontWeight: 500 }}>
          {translateDbText(row.categoryName, language)}
        </span>
      ),
    },
    {
      header: 'PRICE (₹)',
      sortable: true,
      sortKey: 'price',
      align: 'right',
      render: (row: CafeMenuItem) => (
        <span
          style={{
            fontWeight: 700,
            color: 'var(--text-primary, #332218)',
            fontSize: '0.95rem',
            fontVariantNumeric: 'tabular-nums',
            display: 'inline-block',
          }}
        >
          ₹{row.price.toFixed(2)}
        </span>
      ),
    },
    {
      header: 'GST / HSN',
      render: (row: CafeMenuItem) => {
        const hsn = row.hsnCode || '996331';
        const rate = row.taxRate !== undefined ? row.taxRate : 5;
        const pref = row.taxPreference || 'TAXABLE';
        const isExempt = pref === 'EXEMPT' || pref === 'NIL_RATED';
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '2px 8px',
                borderRadius: '6px',
                background: isExempt ? '#FAF0E4' : '#FAF0E4',
                color: isExempt ? '#7B6252' : '#C18553',
                border: isExempt ? '1px solid #EEDFCF' : '1px solid #E8CFB8',
                fontSize: '0.75rem',
                fontWeight: 600,
                width: 'fit-content',
              }}
            >
              <span>{isExempt ? pref : `${rate}% GST`}</span>
              {row.taxInclusive && <span style={{ fontSize: '0.70rem', opacity: 0.8 }}>(Inc)</span>}
            </span>
            <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary, #7B6252)' }}>
              HSN: {hsn}
            </span>
          </div>
        );
      },
    },
    {
      header: 'VARIANTS & ADD-ONS',
      render: (row: CafeMenuItem) => {
        const custs = getItemCustomizations(row);
        if (custs && custs.length > 0) {
          const totalOptions = custs.reduce((acc, g) => acc + g.options.length, 0);
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
              <CafeBadge
                variant="gold"
                icon={<Sparkles size={12} />}
                pill={false}
              >
                {custs.length} Groups ({totalOptions} Opts)
              </CafeBadge>
              <div
                style={{
                  fontSize: '0.72rem',
                  color: 'var(--text-secondary, #7B6252)',
                  maxWidth: '180px',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
                title={custs.map((g) => g.name).join(', ')}
              >
                {custs.map((g) => g.name).slice(0, 2).join(', ')}
                {custs.length > 2 ? '...' : ''}
              </div>
            </div>
          );
        }
        return <span style={{ color: 'var(--text-muted, #9B9A97)', fontSize: '0.80rem' }}>Standard Item</span>;
      },
    },
    {
      header: 'PREP TIME',
      render: (row: CafeMenuItem) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.82rem', color: 'var(--text-secondary, #7B6252)' }}>
          <Clock size={13} color="var(--text-secondary, #7B6252)" />
          <span>{row.preparationTimeMins} mins</span>
        </div>
      ),
    },
    {
      header: 'STATUS',
      render: (row: CafeMenuItem) => (
        <CafeBadge
          variant={row.available ? 'success' : 'danger'}
          dot
        >
          {row.available ? 'Available' : 'Sold Out'}
        </CafeBadge>
      ),
    },
    {
      header: 'ACTIONS',
      render: (row: CafeMenuItem) => (
        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
          <button
            type="button"
            onClick={() => openEdit(row)}
            className="btn btn-sm btn-outline"
            aria-label={`Edit ${row.itemName}`}
            title="Edit Menu Item"
            style={{
              width: '32px',
              height: '32px',
              padding: 0,
              borderRadius: '6px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: '#FFFFFF',
              borderColor: 'var(--border-default, #EEDFCF)',
              color: 'var(--text-primary, #332218)',
            }}
          >
            <Edit3 size={14} />
          </button>
          <button
            type="button"
            onClick={() => handleToggleAvailability(row.id, row.available)}
            className="btn btn-sm btn-outline"
            aria-label={`Mark ${row.itemName} as ${row.available ? 'Out of Stock' : 'In Stock'}`}
            title={row.available ? 'Mark Out of Stock' : 'Mark Available in Stock'}
            style={{
              width: '32px',
              height: '32px',
              padding: 0,
              borderRadius: '6px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: row.available ? '#DC2626' : '#16A34A',
              borderColor: row.available ? '#FECACA' : '#BBF7D0',
              backgroundColor: row.available ? '#FEF2F2' : '#F0FDF4',
            }}
          >
            {row.available ? <EyeOff size={14} /> : <Eye size={14} />}
          </button>
          <button
            type="button"
            onClick={() => setItemToDelete(row)}
            className="btn btn-sm btn-outline"
            aria-label={`Delete ${row.itemName}`}
            title="Delete Menu Item"
            style={{
              width: '32px',
              height: '32px',
              padding: 0,
              borderRadius: '6px',
              color: '#DC2626',
              borderColor: '#FECACA',
              backgroundColor: '#FEF2F2',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="menu-management-container" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Backend Disconnected / Error Banner */}
      {!backendConnected && (
        <CafeAlertBanner
          variant="error"
          title="Backend Disconnected"
          message={backendError || 'Unable to communicate with the cafe backend service.'}
          onRetry={handleRefresh}
          isRetrying={isRefreshing}
          retryLabel="Retry Connection"
        />
      )}

      {/* Page Header */}
      <CafePageHeader
        title={dict.menu?.title || 'Cafe Menu & Catalog Management'}
        subtitle={dict.menu?.subtitle || 'Configure menu recipes, categories, selling prices, and live POS item variants & customizations.'}
        actions={
          <>
            <button
              type="button"
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="cafe-btn cafe-btn--icon"
              title={isRefreshing ? (dict.menu?.refreshing || 'Refreshing...') : (dict.menu?.refresh || 'Refresh')}
              aria-label="Refresh menu items"
            >
              <RefreshCw size={16} className={isRefreshing ? 'animate-spin' : ''} />
            </button>
            <button
              onClick={openCreate}
              className="cafe-btn cafe-btn--primary"
              aria-label="Add new menu item"
              style={{ height: '36px' }}
            >
              <Plus size={16} />
              <span>{dict.menu?.addMenuItem || 'Add Menu Item'}</span>
            </button>
          </>
        }
      />

      {/* Catalog Table */}
      <CafeTable<CafeMenuItem>
        className="menu-table-container"
        columns={columns}
        data={filteredMenuItems}
        minWidth="920px"
        pagination={{
          pageSize: 15,
          pageSizeOptions: [10, 15, 25, 50],
          showSummary: true,
          showPageSizeSelect: true,
        }}
        headerRight={
          <CafeSearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search recipe, variant, or dish..."
            maxWidth="320px"
          />
        }
        emptyState={{
          title: searchQuery ? 'No matching menu items found' : 'No menu items found in catalog',
          description: searchQuery
            ? 'Try adjusting your search terms or clearing the search bar.'
            : 'Click "Add Menu Item" above to add your first dish, recipe, or beverage.',
        }}
      />

      {/* Edit / Add Modal with Tabbed UI (Details vs Variants) */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        maxWidth="740px"
        title={editingId !== null ? `Edit: ${itemForm.itemName || 'Menu Item'}` : 'Add New Cafe Menu Item'}
      >
        <form onSubmit={handleSave}>
          {/* Cupertino/Product Style Sub-Tab Switcher */}
          <div
            role="tablist"
            aria-label="Menu Item Editor Tabs"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              backgroundColor: '#F1F5F9',
              padding: '4px',
              borderRadius: '10px',
              marginBottom: '24px',
            }}
          >
            <button
              type="button"
              role="tab"
              id="tab-details"
              aria-selected={modalTab === 'details'}
              aria-controls="panel-details"
              onClick={() => setModalTab('details')}
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                padding: '8px 14px',
                borderRadius: '8px',
                border: 'none',
                background: modalTab === 'details' ? '#FFFFFF' : 'transparent',
                color: modalTab === 'details' ? 'var(--primary, #C18553)' : 'var(--text-secondary, #7B6252)',
                fontWeight: modalTab === 'details' ? 800 : 600,
                fontSize: '0.85rem',
                cursor: 'pointer',
                boxShadow: modalTab === 'details' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                transition: 'all 0.15s ease',
              }}
            >
              <Coffee size={15} />
              <span>General Item Details</span>
            </button>

            <button
              type="button"
              role="tab"
              id="tab-variants"
              aria-selected={modalTab === 'variants'}
              aria-controls="panel-variants"
              onClick={() => setModalTab('variants')}
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                padding: '8px 14px',
                borderRadius: '8px',
                border: 'none',
                background: modalTab === 'variants' ? '#FFFFFF' : 'transparent',
                color: modalTab === 'variants' ? 'var(--primary, #C18553)' : 'var(--text-secondary, #7B6252)',
                fontWeight: modalTab === 'variants' ? 800 : 600,
                fontSize: '0.85rem',
                cursor: 'pointer',
                boxShadow: modalTab === 'variants' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                transition: 'all 0.15s ease',
              }}
            >
              <SlidersHorizontal size={15} />
              <span>Variants & Customizations</span>
              {hasCustomizations && customizationGroups.length > 0 && (
                <span
                  style={{
                    backgroundColor: '#ECFDF5',
                    color: '#065F46',
                    fontSize: '0.7rem',
                    padding: '1px 7px',
                    borderRadius: '20px',
                    fontWeight: 800,
                    border: '1px solid #A7F3D0',
                  }}
                >
                  {customizationGroups.length} Groups
                </span>
              )}
            </button>
          </div>

          {/* TAB 1: GENERAL ITEM DETAILS */}
          {modalTab === 'details' && (
            <div
              role="tabpanel"
              id="panel-details"
              aria-labelledby="tab-details"
              style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
            >
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" style={{ fontWeight: 700, fontSize: '0.84rem' }}>
                  Dish / Beverage Name <span style={{ color: '#DC2626' }}>*</span>
                </label>
                <input
                  required
                  className="input"
                  value={itemForm.itemName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setItemForm({ ...itemForm, itemName: val });
                    if (formErrors.itemName && val.trim().length >= 2) {
                      setFormErrors((prev) => {
                        const copy = { ...prev };
                        delete copy.itemName;
                        return copy;
                      });
                    }
                  }}
                  onBlur={() => {
                    setTouched((prev) => ({ ...prev, itemName: true }));
                    const trimmed = itemForm.itemName.trim();
                    if (!trimmed) {
                      setFormErrors((prev) => ({ ...prev, itemName: 'Dish / Beverage name is required.' }));
                    } else if (trimmed.length < 2) {
                      setFormErrors((prev) => ({ ...prev, itemName: 'Item name must be at least 2 characters.' }));
                    } else if (trimmed.length > 100) {
                      setFormErrors((prev) => ({ ...prev, itemName: 'Item name cannot exceed 100 characters.' }));
                    }
                  }}
                  aria-invalid={!!formErrors.itemName}
                  style={{
                    borderColor: formErrors.itemName ? '#DC2626' : undefined,
                    boxShadow: formErrors.itemName ? '0 0 0 1px #DC2626' : undefined,
                  }}
                  placeholder="e.g. Artisan Cappuccino, Peri Peri Sandwich"
                />
                {formErrors.itemName && (
                  <span style={{ color: '#DC2626', fontSize: '0.75rem', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <AlertTriangle size={12} /> {formErrors.itemName}
                  </span>
                )}
              </div>

              <div className="grid-2">
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ fontWeight: 700, fontSize: '0.84rem' }}>
                    Category <span style={{ color: '#DC2626' }}>*</span>
                  </label>
                  
                  {/* Custom Searchable / Selectable Category Input with Polished Dropdown */}
                  <div className="cafe-form-combobox" ref={categoryDropdownRef} style={{ position: 'relative' }}>
                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                      <input
                        required
                        className="input"
                        value={itemForm.categoryName}
                        onChange={(e) => {
                          const val = e.target.value;
                          setItemForm({ ...itemForm, categoryName: val });
                          setIsCategoryOpen(true);
                          if (formErrors.categoryName && val.trim()) {
                            setFormErrors((prev) => {
                              const copy = { ...prev };
                              delete copy.categoryName;
                              return copy;
                            });
                          }
                        }}
                        onFocus={() => setIsCategoryOpen(true)}
                        onBlur={() => {
                          setTouched((prev) => ({ ...prev, categoryName: true }));
                          if (!itemForm.categoryName.trim()) {
                            setFormErrors((prev) => ({ ...prev, categoryName: 'Category selection or name is required.' }));
                          }
                        }}
                        aria-invalid={!!formErrors.categoryName}
                        style={{
                          paddingRight: '36px',
                          borderColor: formErrors.categoryName ? '#DC2626' : undefined,
                          boxShadow: formErrors.categoryName ? '0 0 0 1px #DC2626' : undefined,
                        }}
                        placeholder="Select or enter category..."
                      />
                      <button
                        type="button"
                        onClick={() => setIsCategoryOpen(!isCategoryOpen)}
                        tabIndex={-1}
                        style={{
                          position: 'absolute',
                          right: '8px',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          background: 'none',
                          border: 'none',
                          color: '#64748B',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          padding: '4px',
                        }}
                      >
                        <ChevronDown
                          size={15}
                          style={{
                            transition: 'transform 0.16s ease',
                            transform: isCategoryOpen ? 'rotate(180deg)' : 'none',
                          }}
                        />
                      </button>
                    </div>

                    {isCategoryOpen && categories.length > 0 && (
                      <div
                        className="cafe-custom-form-dropdown-menu"
                        style={{
                          position: 'absolute',
                          top: 'calc(100% + 4px)',
                          left: 0,
                          right: 0,
                          maxHeight: '200px',
                          overflowY: 'auto',
                          background: '#FFFFFF',
                          border: '1.5px solid #E2E8F0',
                          borderRadius: '8px',
                          boxShadow: '0 10px 25px -4px rgba(15, 23, 42, 0.12), 0 4px 8px -2px rgba(15, 23, 42, 0.06)',
                          zIndex: 1100,
                          padding: '4px',
                        }}
                      >
                        {categories
                          .filter((c) =>
                            !itemForm.categoryName.trim() ||
                            c.toLowerCase().includes(itemForm.categoryName.toLowerCase())
                          )
                          .map((c) => {
                            const isSelected = itemForm.categoryName.trim().toLowerCase() === c.toLowerCase();
                            return (
                              <button
                                key={c}
                                type="button"
                                className="cafe-custom-form-dropdown-item"
                                onClick={() => {
                                  setItemForm({ ...itemForm, categoryName: c });
                                  setIsCategoryOpen(false);
                                  setFormErrors((prev) => {
                                    const copy = { ...prev };
                                    delete copy.categoryName;
                                    return copy;
                                  });
                                }}
                                style={{
                                  width: '100%',
                                  padding: '8px 12px',
                                  textAlign: 'left',
                                  background: isSelected ? '#FAF0E4' : 'transparent',
                                  color: isSelected ? 'var(--primary, #C18553)' : '#334155',
                                  fontWeight: isSelected ? 650 : 500,
                                  fontSize: '0.82rem',
                                  borderRadius: '6px',
                                  border: 'none',
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                }}
                              >
                                <span>{c}</span>
                                {isSelected && <Check size={14} color="var(--primary, #C18553)" strokeWidth={2.5} />}
                              </button>
                            );
                          })}
                      </div>
                    )}
                  </div>

                  {formErrors.categoryName && (
                    <span style={{ color: '#DC2626', fontSize: '0.75rem', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <AlertTriangle size={12} /> {formErrors.categoryName}
                    </span>
                  )}
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ fontWeight: 700, fontSize: '0.84rem' }}>
                    Base Selling Price (₹) <span style={{ color: '#DC2626' }}>*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    className="input"
                    value={itemForm.price}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setItemForm({ ...itemForm, price: val });
                      if (formErrors.price && val > 0 && val <= 100000) {
                        setFormErrors((prev) => {
                          const copy = { ...prev };
                          delete copy.price;
                          return copy;
                        });
                      }
                    }}
                    onBlur={() => {
                      setTouched((prev) => ({ ...prev, price: true }));
                      const p = Number(itemForm.price);
                      if (isNaN(p) || p <= 0) {
                        setFormErrors((prev) => ({ ...prev, price: 'Base selling price must be greater than ₹0.' }));
                      } else if (p > 100000) {
                        setFormErrors((prev) => ({ ...prev, price: 'Base price cannot exceed ₹1,00,000.' }));
                      }
                    }}
                    aria-invalid={!!formErrors.price}
                    style={{
                      borderColor: formErrors.price ? '#DC2626' : undefined,
                      boxShadow: formErrors.price ? '0 0 0 1px #DC2626' : undefined,
                    }}
                    placeholder="180.00"
                  />
                  {formErrors.price && (
                    <span style={{ color: '#DC2626', fontSize: '0.75rem', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <AlertTriangle size={12} /> {formErrors.price}
                    </span>
                  )}
                </div>
              </div>

              <div className="grid-2">
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ fontWeight: 700, fontSize: '0.84rem' }}>
                    Prep Time (Minutes)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="180"
                    className="input"
                    value={itemForm.preparationTimeMins}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setItemForm({ ...itemForm, preparationTimeMins: val });
                      if (formErrors.preparationTimeMins && val >= 0 && val <= 180) {
                        setFormErrors((prev) => {
                          const copy = { ...prev };
                          delete copy.preparationTimeMins;
                          return copy;
                        });
                      }
                    }}
                    onBlur={() => {
                      setTouched((prev) => ({ ...prev, preparationTimeMins: true }));
                      const prep = Number(itemForm.preparationTimeMins);
                      if (isNaN(prep) || prep < 0) {
                        setFormErrors((prev) => ({ ...prev, preparationTimeMins: 'Preparation time cannot be negative.' }));
                      } else if (prep > 180) {
                        setFormErrors((prev) => ({ ...prev, preparationTimeMins: 'Preparation time cannot exceed 180 minutes.' }));
                      }
                    }}
                    aria-invalid={!!formErrors.preparationTimeMins}
                    style={{
                      borderColor: formErrors.preparationTimeMins ? '#DC2626' : undefined,
                      boxShadow: formErrors.preparationTimeMins ? '0 0 0 1px #DC2626' : undefined,
                    }}
                  />
                  {formErrors.preparationTimeMins && (
                    <span style={{ color: '#DC2626', fontSize: '0.75rem', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <AlertTriangle size={12} /> {formErrors.preparationTimeMins}
                    </span>
                  )}
                </div>

                <div
                  className="form-group"
                  style={{ display: 'flex', alignItems: 'center', gap: 10, paddingTop: 28, marginBottom: 0 }}
                >
                  <input
                    type="checkbox"
                    id="isVegCafe"
                    checked={itemForm.vegetarian}
                    onChange={(e) => setItemForm({ ...itemForm, vegetarian: e.target.checked })}
                    style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                  />
                  <label
                    htmlFor="isVegCafe"
                    className="form-label"
                    style={{ marginBottom: 0, cursor: 'pointer', fontWeight: 700 }}
                  >
                    Vegetarian Dish (Green Dot)
                  </label>
                </div>
              </div>

              {/* Item Photo & Image Upload Option */}
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" style={{ fontWeight: 700, fontSize: '0.84rem' }}>
                  Item Photo (Upload Image or Enter URL)
                </label>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                  {/* Image Preview Thumbnail */}
                  <div
                    style={{
                      width: '46px',
                      height: '46px',
                      borderRadius: '8px',
                      overflow: 'hidden',
                      flexShrink: 0,
                      border: '1.5px solid #E2E8F0',
                      background: '#F8FAFC',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <img
                      src={itemForm.image || getItemImage({ categoryName: itemForm.categoryName })}
                      alt="preview"
                      onError={(e) => {
                        e.currentTarget.src =
                          'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=500&q=80';
                      }}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  </div>

                  {/* URL Text Input */}
                  <input
                    className="input"
                    style={{
                      flex: 1,
                      minWidth: '200px',
                      borderColor: formErrors.image ? '#DC2626' : undefined,
                      boxShadow: formErrors.image ? '0 0 0 1px #DC2626' : undefined,
                    }}
                    placeholder="https://images.unsplash.com/photo-... or upload from device"
                    value={itemForm.image || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      setItemForm({ ...itemForm, image: val });
                      if (formErrors.image && (!val.trim() || /^https?:\/\/.+/i.test(val.trim()) || val.trim().startsWith('/') || val.trim().startsWith('data:'))) {
                        setFormErrors((prev) => {
                          const copy = { ...prev };
                          delete copy.image;
                          return copy;
                        });
                      }
                    }}
                    onBlur={() => {
                      const trimmed = (itemForm.image || '').trim();
                      if (trimmed && !/^https?:\/\/.+/i.test(trimmed) && !trimmed.startsWith('/') && !trimmed.startsWith('data:')) {
                        setFormErrors((prev) => ({ ...prev, image: 'Enter a valid image URL starting with http(s):// or upload an image.' }));
                      }
                    }}
                    aria-invalid={!!formErrors.image}
                  />

                  {/* Hidden Native File Input */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={handleImageUpload}
                  />

                  {/* Upload Image Button */}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '0 14px',
                      height: '38px',
                      borderRadius: '8px',
                      border: '1.5px solid #CBD5E1',
                      background: '#F8FAFC',
                      color: '#1E293B',
                      fontSize: '0.82rem',
                      fontWeight: 650,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                      transition: 'all 0.15s ease',
                      flexShrink: 0,
                    }}
                  >
                    <UploadCloud size={16} color="#C18553" />
                    <span>Upload Image</span>
                  </button>

                  {/* Remove custom image button if present */}
                  {itemForm.image && (
                    <button
                      type="button"
                      onClick={() => setItemForm({ ...itemForm, image: '' })}
                      title="Clear custom photo"
                      style={{
                        padding: '6px 10px',
                        height: '38px',
                        borderRadius: '8px',
                        border: '1px solid #E2E8F0',
                        background: '#FFFFFF',
                        color: '#64748B',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      Clear
                    </button>
                  )}
                </div>
                {formErrors.image && (
                  <span style={{ color: '#DC2626', fontSize: '0.75rem', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <AlertTriangle size={12} /> {formErrors.image}
                  </span>
                )}
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" style={{ fontWeight: 700, fontSize: '0.84rem' }}>
                  Description / Recipe Details
                </label>
                <textarea
                  className="textarea"
                  rows={2}
                  value={itemForm.description}
                  onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })}
                  placeholder="Ingredients, tasting notes, and preparation specifics..."
                />
              </div>

              {/* GST & HSN Classification Section */}
              <div
                style={{
                  padding: '14px',
                  borderRadius: '12px',
                  backgroundColor: '#F8FAFC',
                  border: '1.5px solid #E2E8F0',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '0.88rem', color: '#0F172A' }}>
                      GST & Statutory Classification
                    </div>
                    <div style={{ fontSize: '0.74rem', color: '#64748B' }}>
                      Assign applicable HSN/SAC code, GST rate, and tax treatment for invoice compliance
                    </div>
                  </div>
                  <span
                    style={{
                      fontSize: '0.72rem',
                      fontWeight: 750,
                      padding: '2px 8px',
                      borderRadius: '12px',
                      backgroundColor: itemForm.taxPreference === 'EXEMPT' ? '#F1F5F9' : '#ECFDF5',
                      color: itemForm.taxPreference === 'EXEMPT' ? '#475569' : '#047857',
                      border: '1px solid currentColor',
                    }}
                  >
                    {itemForm.taxPreference === 'EXEMPT' ? 'Exempt' : `${itemForm.taxRate ?? 5}% Taxable`}
                  </span>
                </div>

                <div className="grid-2">
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label" style={{ fontWeight: 700, fontSize: '0.82rem' }}>
                      HSN / SAC Code
                    </label>

                    {/* Custom Searchable HSN/SAC Dropdown */}
                    <div className="cafe-form-combobox" ref={hsnDropdownRef} style={{ position: 'relative' }}>
                      <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                        <input
                          className="input"
                          value={itemForm.hsnCode || ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            setItemForm({ ...itemForm, hsnCode: val });
                            setIsHsnOpen(true);
                            if (formErrors.hsnCode && (!val.trim() || /^\d{4,8}$/.test(val.trim()))) {
                              setFormErrors((prev) => {
                                const copy = { ...prev };
                                delete copy.hsnCode;
                                return copy;
                              });
                            }
                          }}
                          onFocus={() => setIsHsnOpen(true)}
                          onBlur={() => {
                            const trimmed = (itemForm.hsnCode || '').trim();
                            if (trimmed && !/^\d{4,8}$/.test(trimmed)) {
                              setFormErrors((prev) => ({ ...prev, hsnCode: 'HSN/SAC code must be between 4 and 8 digits.' }));
                            }
                          }}
                          aria-invalid={!!formErrors.hsnCode}
                          style={{
                            paddingRight: '36px',
                            borderColor: formErrors.hsnCode ? '#DC2626' : undefined,
                            boxShadow: formErrors.hsnCode ? '0 0 0 1px #DC2626' : undefined,
                          }}
                          placeholder="Select or enter HSN (e.g. 996331)..."
                        />
                        <button
                          type="button"
                          onClick={() => setIsHsnOpen(!isHsnOpen)}
                          tabIndex={-1}
                          style={{
                            position: 'absolute',
                            right: '8px',
                            top: '50%',
                            transform: 'translateY(-50%)',
                            background: 'none',
                            border: 'none',
                            color: '#64748B',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            padding: '4px',
                          }}
                        >
                          <ChevronDown
                            size={15}
                            style={{
                              transition: 'transform 0.16s ease',
                              transform: isHsnOpen ? 'rotate(180deg)' : 'none',
                            }}
                          />
                        </button>
                      </div>

                      {isHsnOpen && (
                        <div
                          className="cafe-custom-form-dropdown-menu"
                          style={{
                            position: 'absolute',
                            top: 'calc(100% + 4px)',
                            left: 0,
                            right: 0,
                            maxHeight: '220px',
                            overflowY: 'auto',
                            background: '#FFFFFF',
                            border: '1.5px solid #E2E8F0',
                            borderRadius: '8px',
                            boxShadow: '0 10px 25px -4px rgba(15, 23, 42, 0.12), 0 4px 8px -2px rgba(15, 23, 42, 0.06)',
                            zIndex: 1100,
                            padding: '4px',
                          }}
                        >
                          {[
                            { code: '996331', description: 'Restaurant service with food/beverage', taxRate: 5 },
                            { code: '996332', description: 'Takeaway / Delivery / Counter Food Service', taxRate: 5 },
                            { code: '2106', description: 'Food preparations, syrups, snacks', taxRate: 12 },
                            { code: '2202', description: 'Aerated / Flavored beverages', taxRate: 18 },
                            { code: '1905', description: 'Pastries, cakes, biscuits & bakery', taxRate: 18 },
                            ...availableHsnCodes.map((h) => ({
                              code: h.code,
                              description: h.description,
                              taxRate: h.taxRate,
                            })),
                          ]
                            .filter((item, idx, arr) => arr.findIndex((x) => x.code === item.code) === idx)
                            .filter(
                              (h) =>
                                !itemForm.hsnCode ||
                                h.code.includes(itemForm.hsnCode) ||
                                h.description.toLowerCase().includes((itemForm.hsnCode || '').toLowerCase())
                            )
                            .map((h) => {
                              const isSelected = itemForm.hsnCode === h.code;
                              return (
                                <button
                                  key={h.code}
                                  type="button"
                                  className="cafe-custom-form-dropdown-item"
                                  onClick={() => {
                                    setItemForm({
                                      ...itemForm,
                                      hsnCode: h.code,
                                      hsnDescription: h.description,
                                      taxRate: h.taxRate !== undefined ? h.taxRate : itemForm.taxRate,
                                    });
                                    setIsHsnOpen(false);
                                    setFormErrors((prev) => {
                                      const copy = { ...prev };
                                      delete copy.hsnCode;
                                      return copy;
                                    });
                                  }}
                                  style={{
                                    width: '100%',
                                    padding: '8px 10px',
                                    textAlign: 'left',
                                    background: isSelected ? '#FAF0E4' : 'transparent',
                                    color: '#1E293B',
                                    borderRadius: '6px',
                                    border: 'none',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    gap: '8px',
                                  }}
                                >
                                  <div>
                                    <div style={{ fontWeight: 700, fontSize: '0.82rem', color: isSelected ? 'var(--primary, #C18553)' : '#0F172A' }}>
                                      {h.code} ({h.taxRate}%)
                                    </div>
                                    <div style={{ fontSize: '0.72rem', color: '#64748B', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '240px' }}>
                                      {h.description}
                                    </div>
                                  </div>
                                  {isSelected && <Check size={14} color="var(--primary, #C18553)" strokeWidth={2.5} />}
                                </button>
                              );
                            })}
                        </div>
                      )}
                    </div>

                    {formErrors.hsnCode && (
                      <span style={{ color: '#DC2626', fontSize: '0.75rem', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <AlertTriangle size={12} /> {formErrors.hsnCode}
                      </span>
                    )}
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label" style={{ fontWeight: 700, fontSize: '0.82rem' }}>
                      Applicable GST Rate (%)
                    </label>
                    <select
                      className="select"
                      value={itemForm.taxRate !== undefined ? itemForm.taxRate : 5}
                      onChange={(e) => setItemForm({ ...itemForm, taxRate: Number(e.target.value) })}
                    >
                      <option value="0">0% (Nil Rated / Exempt)</option>
                      <option value="5">5% (Standard Restaurant Services)</option>
                      <option value="12">12% (Packaged Foods / Confectionery)</option>
                      <option value="18">18% (Outdoor Catering / Beverages / Pastries)</option>
                      <option value="28">28% (Aerated Drinks / Special Confection)</option>
                    </select>
                  </div>
                </div>

                <div className="grid-2">
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label" style={{ fontWeight: 700, fontSize: '0.82rem' }}>
                      Tax Treatment Preference
                    </label>
                    <select
                      className="select"
                      value={itemForm.taxPreference || 'TAXABLE'}
                      onChange={(e) => setItemForm({ ...itemForm, taxPreference: e.target.value })}
                    >
                      <option value="TAXABLE">Taxable (Standard GST applies)</option>
                      <option value="EXEMPT">Exempt Supply (Section 11)</option>
                      <option value="NIL_RATED">Nil Rated (0% tariff)</option>
                      <option value="NON_GST">Non-GST Supply (Outside GST scope)</option>
                    </select>
                  </div>

                  <div
                    className="form-group"
                    style={{ display: 'flex', alignItems: 'center', gap: 10, paddingTop: 24, marginBottom: 0 }}
                  >
                    <input
                      type="checkbox"
                      id="taxInclusiveCafe"
                      checked={itemForm.taxInclusive ?? false}
                      onChange={(e) => setItemForm({ ...itemForm, taxInclusive: e.target.checked })}
                      style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                    />
                    <label
                      htmlFor="taxInclusiveCafe"
                      className="form-label"
                      style={{ marginBottom: 0, cursor: 'pointer', fontWeight: 700, fontSize: '0.84rem' }}
                    >
                      Price Includes GST (Tax-Inclusive)
                    </label>
                  </div>
                </div>
              </div>

              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: '10px',
                  backgroundColor: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ fontWeight: 750, fontSize: '0.86rem', color: '#1E293B' }}>
                    Available for POS Billing
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#64748B' }}>
                    Uncheck to temporarily mark as Sold Out on cashier terminals
                  </div>
                </div>
                <input
                  type="checkbox"
                  id="availableCafe"
                  checked={itemForm.available}
                  onChange={(e) => setItemForm({ ...itemForm, available: e.target.checked })}
                  style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                />
              </div>
            </div>
          )}

          {/* TAB 2: VARIANTS & CUSTOMIZATIONS MANAGER */}
          {modalTab === 'variants' && (
            <div
              role="tabpanel"
              id="panel-variants"
              aria-labelledby="tab-variants"
              style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
            >
              {/* Master Customization Toggle Banner */}
              <div
                style={{
                  padding: '16px',
                  borderRadius: '12px',
                  backgroundColor: hasCustomizations ? '#F0FDF4' : '#F8FAFC',
                  border: hasCustomizations ? '1.5px solid #86EFAC' : '1px solid #E2E8F0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div
                    style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '10px',
                      backgroundColor: hasCustomizations ? '#DCFCE7' : '#E2E8F0',
                      color: hasCustomizations ? '#15803D' : '#64748B',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Sparkles size={20} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '0.94rem', color: '#0F172A' }}>
                      Enable Item Variants & Customizations
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#475569' }}>
                      Allows cashiers & waitstaff in Live POS to customize this item with milk choice, size, toppings, and add-ons.
                    </div>
                  </div>
                </div>

                <label className="switch" style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={hasCustomizations}
                    onChange={(e) => {
                      const enabled = e.target.checked;
                      setHasCustomizations(enabled);
                      if (enabled && customizationGroups.length === 0) {
                        const defaultPresets = getDefaultPresetsForCategory(itemForm.categoryName);
                        setCustomizationGroups(defaultPresets);
                      }
                    }}
                  />
                  <span
                    style={{
                      fontWeight: 750,
                      fontSize: '0.82rem',
                      color: hasCustomizations ? '#15803D' : '#64748B',
                    }}
                  >
                    {hasCustomizations ? 'Active' : 'Disabled'}
                  </span>
                </label>
              </div>

              {/* Quick Preset Library Bar */}
              {hasCustomizations && (
                <div
                  style={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: '10px',
                    padding: '12px 14px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '8px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Layers size={14} color="#64748B" />
                    <span style={{ fontSize: '0.76rem', fontWeight: 750, color: '#475569', textTransform: 'uppercase' }}>
                      Quick Templates:
                    </span>
                  </div>

                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => handleApplyPreset('coffee')}
                      className="btn btn-sm"
                      style={{ fontSize: '0.78rem', fontWeight: 650, padding: '4px 10px', borderRadius: '6px', background: '#F1F5F9', border: '1px solid #CBD5E1', color: '#334155' }}
                    >
                      Beverage Presets
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyPreset('food')}
                      className="btn btn-sm"
                      style={{ fontSize: '0.78rem', fontWeight: 650, padding: '4px 10px', borderRadius: '6px', background: '#F1F5F9', border: '1px solid #CBD5E1', color: '#334155' }}
                    >
                      Food / Toppings
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyPreset('bakery')}
                      className="btn btn-sm"
                      style={{ fontSize: '0.78rem', fontWeight: 650, padding: '4px 10px', borderRadius: '6px', background: '#F1F5F9', border: '1px solid #CBD5E1', color: '#334155' }}
                    >
                      Bakery Presets
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyPreset('generic')}
                      className="btn btn-sm"
                      style={{ fontSize: '0.78rem', fontWeight: 650, padding: '4px 10px', borderRadius: '6px', background: '#F1F5F9', border: '1px solid #CBD5E1', color: '#334155' }}
                    >
                      Size Only
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyPreset('clear')}
                      className="btn btn-sm"
                      style={{ fontSize: '0.78rem', fontWeight: 650, padding: '4px 10px', borderRadius: '6px', color: '#DC2626', background: '#FEF2F2', border: '1px solid #FECACA' }}
                    >
                      Clear
                    </button>
                  </div>
                </div>
              )}

              {/* Customization Groups Editor */}
              {hasCustomizations ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', maxHeight: '340px', overflowY: 'auto', paddingRight: '4px' }}>
                  {customizationGroups.length === 0 ? (
                    <div
                      style={{
                        padding: '30px 20px',
                        textAlign: 'center',
                        backgroundColor: '#F8FAFC',
                        border: '1.5px dashed #CBD5E1',
                        borderRadius: '12px',
                      }}
                    >
                      <Sparkles size={24} color="#94A3B8" style={{ margin: '0 auto 8px auto' }} />
                      <div style={{ fontWeight: 750, fontSize: '0.9rem', color: '#475569' }}>
                        No variant groups added yet
                      </div>
                      <p style={{ fontSize: '0.78rem', color: '#94A3B8', margin: '4px 0 12px 0' }}>
                        Click one of the Quick Templates above, or create a custom group below.
                      </p>
                      <button
                        type="button"
                        onClick={handleAddGroup}
                        className="btn btn-sm btn-cafe"
                        style={{ fontSize: '0.8rem', padding: '6px 14px' }}
                      >
                        <Plus size={14} /> Add First Customization Group
                      </button>
                    </div>
                  ) : (
                    customizationGroups.map((group, gIdx) => (
                      <div
                        key={group.id}
                        style={{
                          backgroundColor: '#FFFFFF',
                          border: '1.5px solid #E2E8F0',
                          borderRadius: '12px',
                          padding: '14px 16px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '12px',
                          boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                        }}
                      >
                        {/* Group Header Row */}
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            flexWrap: 'wrap',
                            gap: '10px',
                            borderBottom: '1px solid #F1F5F9',
                            paddingBottom: '10px',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: '220px' }}>
                            <span
                              style={{
                                width: '22px',
                                height: '22px',
                                borderRadius: '50%',
                                backgroundColor: 'var(--primary, #C18553)',
                                color: '#FFFFFF',
                                fontSize: '0.72rem',
                                fontWeight: 800,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                              }}
                            >
                              {gIdx + 1}
                            </span>
                            <input
                              type="text"
                              value={group.name}
                              onChange={(e) => handleUpdateGroupName(group.id, e.target.value)}
                              placeholder="Group Name (e.g. Milk Choice, Size)"
                              style={{
                                fontWeight: 800,
                                fontSize: '0.9rem',
                                color: '#0F172A',
                                border: '1px solid transparent',
                                borderRadius: '6px',
                                padding: '4px 8px',
                                outline: 'none',
                                width: '100%',
                              }}
                              onFocus={(e) => (e.target.style.borderColor = '#CBD5E1')}
                              onBlur={(e) => (e.target.style.borderColor = 'transparent')}
                            />
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            {/* Single vs Multiple Choice */}
                            <select
                              value={group.type}
                              onChange={(e) =>
                                handleUpdateGroupType(group.id, e.target.value as 'single' | 'multiple')
                              }
                              style={{
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                padding: '4px 8px',
                                borderRadius: '6px',
                                border: '1px solid #CBD5E1',
                                background: '#F8FAFC',
                                color: '#334155',
                              }}
                            >
                              <option value="single">Single Choice (Radio)</option>
                              <option value="multiple">Multiple Choice (Checkbox)</option>
                            </select>

                            {/* Required toggle */}
                            <label
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                fontSize: '0.75rem',
                                fontWeight: 600,
                                color: '#475569',
                                cursor: 'pointer',
                              }}
                            >
                              <input
                                type="checkbox"
                                checked={group.required ?? false}
                                onChange={(e) => handleUpdateGroupRequired(group.id, e.target.checked)}
                              />
                              <span>Required</span>
                            </label>

                            {/* Delete Group */}
                            <button
                              type="button"
                              onClick={() => handleRemoveGroup(group.id)}
                              style={{
                                background: 'transparent',
                                border: 'none',
                                color: '#94A3B8',
                                cursor: 'pointer',
                                padding: '4px',
                                borderRadius: '4px',
                                display: 'flex',
                                alignItems: 'center',
                              }}
                              title="Delete Group"
                              onMouseEnter={(e) => (e.currentTarget.style.color = '#DC2626')}
                              onMouseLeave={(e) => (e.currentTarget.style.color = '#94A3B8')}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </div>

                        {/* Options List */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <div
                            style={{
                              display: 'grid',
                              gridTemplateColumns: '1fr 110px 32px',
                              gap: '8px',
                              fontSize: '0.72rem',
                              fontWeight: 750,
                              color: '#64748B',
                              paddingLeft: '4px',
                            }}
                          >
                            <span>Option Name</span>
                            <span>Extra Price (₹)</span>
                            <span />
                          </div>

                          {group.options.map((opt) => (
                            <div
                              key={opt.id}
                              style={{
                                display: 'grid',
                                gridTemplateColumns: '1fr 110px 32px',
                                gap: '8px',
                                alignItems: 'center',
                              }}
                            >
                              <input
                                type="text"
                                className="input"
                                value={opt.name}
                                onChange={(e) =>
                                  handleUpdateOption(group.id, opt.id, { name: e.target.value })
                                }
                                placeholder="e.g. Oat Milk, Extra Cheese"
                                style={{ fontSize: '0.82rem', padding: '6px 10px' }}
                              />

                              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                                <span
                                  style={{
                                    position: 'absolute',
                                    left: '8px',
                                    fontSize: '0.78rem',
                                    fontWeight: 700,
                                    color: '#64748B',
                                  }}
                                >
                                  ₹
                                </span>
                                <input
                                  type="number"
                                  min="0"
                                  step="5"
                                  className="input"
                                  value={opt.price}
                                  onChange={(e) =>
                                    handleUpdateOption(group.id, opt.id, {
                                      price: Number(e.target.value) || 0,
                                    })
                                  }
                                  style={{ paddingLeft: '20px', fontSize: '0.82rem', padding: '6px 6px 6px 20px' }}
                                />
                              </div>

                              <button
                                type="button"
                                onClick={() => handleRemoveOption(group.id, opt.id)}
                                disabled={group.options.length <= 1}
                                style={{
                                  background: 'transparent',
                                  border: 'none',
                                  color: group.options.length <= 1 ? '#CBD5E1' : '#94A3B8',
                                  cursor: group.options.length <= 1 ? 'not-allowed' : 'pointer',
                                  padding: '4px',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                                title="Remove Option"
                              >
                                <X size={15} />
                              </button>
                            </div>
                          ))}

                          <button
                            type="button"
                            onClick={() => handleAddOption(group.id)}
                            style={{
                              marginTop: '4px',
                              alignSelf: 'flex-start',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              fontSize: '0.76rem',
                              fontWeight: 700,
                              color: 'var(--text-primary, #332218)',
                              background: '#ECFDF5',
                              border: '1px solid #A7F3D0',
                              borderRadius: '6px',
                              padding: '4px 10px',
                              cursor: 'pointer',
                            }}
                          >
                            <Plus size={13} />
                            <span>Add Option</span>
                          </button>
                        </div>
                      </div>
                    ))
                  )}

                  {/* Add Group Action Button */}
                  <button
                    type="button"
                    onClick={handleAddGroup}
                    style={{
                      width: '100%',
                      padding: '12px',
                      borderRadius: '10px',
                      border: '1.5px dashed var(--primary, #C18553)',
                      background: '#F0FDF4',
                      color: 'var(--text-primary, #332218)',
                      fontWeight: 750,
                      fontSize: '0.84rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <Plus size={16} />
                    <span>Add Another Customization Group</span>
                  </button>
                </div>
              ) : (
                <div
                  style={{
                    padding: '30px 20px',
                    textAlign: 'center',
                    backgroundColor: '#F8FAFC',
                    borderRadius: '12px',
                    border: '1px solid #E2E8F0',
                  }}
                >
                  <Tag size={24} color="#94A3B8" style={{ margin: '0 auto 8px auto' }} />
                  <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#475569' }}>
                    Standard Item (No Customizations)
                  </div>
                  <p style={{ fontSize: '0.78rem', color: '#64748B', margin: '4px 0 12px 0' }}>
                    When variants are disabled, clicking this item in Live POS immediately adds 1 unit to the cart at the base price (₹{itemForm.price.toFixed(2)}).
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setHasCustomizations(true);
                      const defaultPresets = getDefaultPresetsForCategory(itemForm.categoryName);
                      setCustomizationGroups(defaultPresets);
                    }}
                    className="btn btn-sm btn-cafe"
                    style={{ fontSize: '0.8rem', padding: '6px 14px' }}
                  >
                    <Sparkles size={14} /> Enable Variants & Modifiers
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Modal Footer */}
          <div
            className="modal-footer"
            style={{
              margin: '20px -24px -24px',
              padding: '16px 24px',
              borderTop: '1px solid #E2E8F0',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <div style={{ fontSize: '0.8rem', color: '#64748B' }}>
              Base Price: <strong style={{ color: 'var(--text-primary, #332218)' }}>₹{Number(itemForm.price || 0).toFixed(2)}</strong>
              {hasCustomizations && (
                <span style={{ marginLeft: '8px', color: '#B45309', fontWeight: 700 }}>
                  ({customizationGroups.length} Customization Groups)
                </span>
              )}
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="btn btn-secondary"
                style={{ fontSize: '0.84rem' }}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-cafe"
                style={{
                  fontSize: '0.84rem',
                  fontWeight: 750,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <Check size={15} />
                <span>Save Menu Item</span>
              </button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(itemToDelete)}
        onClose={() => !isDeleting && setItemToDelete(null)}
        title="Delete Menu Item"
        maxWidth="460px"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '50%',
                backgroundColor: '#FEE2E2',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#DC2626',
                flexShrink: 0,
              }}
            >
              <Trash2 size={20} />
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.98rem', color: '#1E293B' }}>
                Delete "{itemToDelete?.itemName}"?
              </div>
              <div style={{ fontSize: '0.82rem', color: '#64748B', marginTop: '2px' }}>
                Are you sure you want to permanently remove this dish from the menu catalog? This action cannot be undone.
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '10px',
              paddingTop: '12px',
              borderTop: '1px solid #E2E8F0',
            }}
          >
            <button
              type="button"
              disabled={isDeleting}
              onClick={() => setItemToDelete(null)}
              className="btn btn-secondary"
              style={{ fontSize: '0.84rem' }}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isDeleting}
              onClick={handleDeleteMenuItem}
              className="btn btn-danger"
              style={{
                fontSize: '0.84rem',
                fontWeight: 700,
                backgroundColor: '#DC2626',
                color: '#FFFFFF',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              {isDeleting ? <RefreshCw size={14} className="animate-spin" /> : <Trash2 size={14} />}
              <span>{isDeleting ? 'Deleting...' : 'Delete Item'}</span>
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default CafeMenuManagement;
