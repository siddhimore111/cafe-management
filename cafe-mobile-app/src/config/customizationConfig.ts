import AsyncStorage from '@react-native-async-storage/async-storage';
import { CafeMenuItem } from '../types';

export interface CustomizationOption {
  id: string;
  name: string;
  price: number;
}

export interface CustomizationGroup {
  id: string;
  name: string;
  type: 'single' | 'multiple';
  required?: boolean;
  options: CustomizationOption[];
}

export interface SelectedCustomization {
  groupId: string;
  groupName: string;
  optionId: string;
  optionName: string;
  price: number;
}

// Preset Libraries for Quick One-Click Configuration
export const COFFEE_PRESETS: CustomizationGroup[] = [
  {
    id: 'size',
    name: 'Beverage Size',
    type: 'single',
    required: true,
    options: [
      { id: 'regular', name: 'Regular (250ml)', price: 0 },
      { id: 'medium', name: 'Medium (350ml)', price: 30 },
      { id: 'large', name: 'Large (450ml)', price: 50 },
    ],
  },
  {
    id: 'milk',
    name: 'Milk Choice',
    type: 'single',
    required: false,
    options: [
      { id: 'regular-milk', name: 'Dairy Milk', price: 0 },
      { id: 'oat-milk', name: 'Oat Milk (+₹40)', price: 40 },
      { id: 'almond-milk', name: 'Almond Milk (+₹45)', price: 45 },
      { id: 'soy-milk', name: 'Soy Milk (+₹35)', price: 35 },
    ],
  },
  {
    id: 'sugar',
    name: 'Sweetness / Sugar Level',
    type: 'single',
    required: false,
    options: [
      { id: 'normal-sugar', name: 'Standard Sweetness', price: 0 },
      { id: 'less-sugar', name: 'Less Sugar (50%)', price: 0 },
      { id: 'no-sugar', name: 'Sugar Free', price: 0 },
      { id: 'extra-sweet', name: 'Extra Sweet', price: 0 },
    ],
  },
  {
    id: 'espresso-shots',
    name: 'Coffee Strength',
    type: 'single',
    required: false,
    options: [
      { id: 'regular-shot', name: 'Regular Shot', price: 0 },
      { id: 'double-shot', name: 'Extra Shot (+₹40)', price: 40 },
      { id: 'decaf', name: 'Decaf (+₹20)', price: 20 },
    ],
  },
  {
    id: 'flavors',
    name: 'Syrup / Add-ons',
    type: 'multiple',
    required: false,
    options: [
      { id: 'vanilla-syrup', name: 'Vanilla Syrup (+₹30)', price: 30 },
      { id: 'caramel-drizzle', name: 'Caramel Drizzle (+₹30)', price: 30 },
      { id: 'hazelnut-syrup', name: 'Hazelnut Syrup (+₹35)', price: 35 },
      { id: 'whipped-cream', name: 'Whipped Cream (+₹40)', price: 40 },
    ],
  },
];

export const FOOD_PRESETS: CustomizationGroup[] = [
  {
    id: 'portion',
    name: 'Portion / Size',
    type: 'single',
    required: true,
    options: [
      { id: 'regular-portion', name: 'Regular Portion', price: 0 },
      { id: 'large-portion', name: 'Large Portion (+₹60)', price: 60 },
    ],
  },
  {
    id: 'bread',
    name: 'Bread Type',
    type: 'single',
    required: false,
    options: [
      { id: 'regular-bread', name: 'Standard Sourdough', price: 0 },
      { id: 'whole-wheat', name: 'Multigrain / Wheat (+₹20)', price: 20 },
      { id: 'gluten-free', name: 'Gluten Free (+₹40)', price: 40 },
    ],
  },
  {
    id: 'food-addons',
    name: 'Add-ons & Toppings',
    type: 'multiple',
    required: false,
    options: [
      { id: 'extra-cheese', name: 'Extra Cheese Slice (+₹35)', price: 35 },
      { id: 'peri-peri-dust', name: 'Peri-Peri Dust (+₹15)', price: 15 },
      { id: 'grilled-paneer', name: 'Grilled Paneer (+₹50)', price: 50 },
      { id: 'jalapenos', name: 'Jalapeños & Olives (+₹25)', price: 25 },
    ],
  },
  {
    id: 'spiciness',
    name: 'Spice Level',
    type: 'single',
    required: false,
    options: [
      { id: 'mild', name: 'Mild', price: 0 },
      { id: 'medium-spice', name: 'Medium Spicy', price: 0 },
      { id: 'extra-spicy', name: 'Extra Hot & Spicy', price: 0 },
    ],
  },
];

export const BAKERY_PRESETS: CustomizationGroup[] = [
  {
    id: 'serving-temp',
    name: 'Serving Temperature',
    type: 'single',
    required: false,
    options: [
      { id: 'warm', name: 'Served Warm', price: 0 },
      { id: 'room-temp', name: 'Room Temperature', price: 0 },
    ],
  },
  {
    id: 'dessert-addons',
    name: 'Dessert Toppings',
    type: 'multiple',
    required: false,
    options: [
      { id: 'vanilla-icecream', name: 'Ice Cream Scoop (+₹50)', price: 50 },
      { id: 'chocolate-ganache', name: 'Belgian Ganache (+₹35)', price: 35 },
      { id: 'roasted-nuts', name: 'Roasted Almonds (+₹30)', price: 30 },
    ],
  },
];

export const GENERIC_PRESETS: CustomizationGroup[] = [
  {
    id: 'variant-size',
    name: 'Size / Portion',
    type: 'single',
    required: true,
    options: [
      { id: 'standard', name: 'Regular Size', price: 0 },
      { id: 'large', name: 'Large Size (+₹40)', price: 40 },
    ],
  },
  {
    id: 'generic-addons',
    name: 'Add-ons & Extras',
    type: 'multiple',
    required: false,
    options: [
      { id: 'extra-dip', name: 'Special Dip (+₹25)', price: 25 },
      { id: 'cheese-dip', name: 'Warm Cheese Dip (+₹40)', price: 40 },
    ],
  },
];

export const getDefaultPresetsForCategory = (categoryName: string = ''): CustomizationGroup[] => {
  const cat = (categoryName || '').toLowerCase();
  if (cat.includes('coffee') || cat.includes('tea') || cat.includes('beverage') || cat.includes('drink')) {
    return JSON.parse(JSON.stringify(COFFEE_PRESETS));
  }
  if (cat.includes('sandwich') || cat.includes('pizza') || cat.includes('burger') || cat.includes('sides') || cat.includes('fries') || cat.includes('main')) {
    return JSON.parse(JSON.stringify(FOOD_PRESETS));
  }
  if (cat.includes('bakery') || cat.includes('dessert') || cat.includes('cake') || cat.includes('pastry')) {
    return JSON.parse(JSON.stringify(BAKERY_PRESETS));
  }
  return JSON.parse(JSON.stringify(GENERIC_PRESETS));
};

export const saveItemCustomizations = async (itemId: number, groups: CustomizationGroup[]): Promise<void> => {
  try {
    await AsyncStorage.setItem(`cafe_item_customizations_${itemId}`, JSON.stringify(groups));
  } catch (e) {
    console.error('Failed to save item customizations:', e);
  }
};

export const getItemCustomizations = (item: CafeMenuItem): CustomizationGroup[] => {
  if (!item) return [];

  if (item.customizations !== undefined && item.customizations !== null) {
    if (item.customizations === 'none' || item.customizations === 'disabled') {
      return [];
    }
    if (Array.isArray(item.customizations)) return item.customizations;
    try {
      const parsed = typeof item.customizations === 'string' ? JSON.parse(item.customizations) : item.customizations;
      if (Array.isArray(parsed)) return parsed;
    } catch {}
  }

  const cat = (item.categoryName || '').toLowerCase();
  const name = (item.itemName || '').toLowerCase();

  // Coffee / Tea beverages
  if (cat.includes('coffee') || cat.includes('tea') || cat.includes('beverage') || name.includes('latte') || name.includes('cappuccino') || name.includes('brew')) {
    return COFFEE_PRESETS;
  }

  // Food / Sandwiches / Burgers / Pizzas
  if (cat.includes('sandwich') || cat.includes('pizza') || cat.includes('burger') || cat.includes('sides') || name.includes('sandwich') || name.includes('fries')) {
    return FOOD_PRESETS;
  }

  // Bakery / Desserts
  if (cat.includes('bakery') || cat.includes('dessert') || name.includes('brownie') || name.includes('croissant') || name.includes('cake')) {
    return BAKERY_PRESETS;
  }

  return [];
};
