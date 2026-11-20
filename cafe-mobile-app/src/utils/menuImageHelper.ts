/**
 * Menu Item Image Helper
 * Resolves professional high-definition food/beverage photography
 * matching exact item names and categories.
 */

// Specific item-name pattern matches mapped to curated Unsplash food/beverage photos
const ITEM_NAME_IMAGE_MAP: { patterns: RegExp[]; url: string }[] = [
  // Hot Coffees
  {
    patterns: [/\bcappuccino\b/i, /\bflat\s*white\b/i],
    url: 'https://images.unsplash.com/photo-1577968897966-3d4325b36b61?w=500&q=80',
  },
  {
    patterns: [/\blatte\b/i, /\bvanilla\s*latte\b/i, /\bcaramel\s*latte\b/i],
    url: 'https://images.unsplash.com/photo-1534778101976-62847782c213?w=500&q=80',
  },
  {
    patterns: [/\bespresso\b/i, /\bamericano\b/i, /\bblack\s*coffee\b/i, /\bristretto\b/i, /\blungo\b/i],
    url: 'https://images.unsplash.com/photo-1510591509098-f4fdc6d0ff04?w=500&q=80',
  },
  {
    patterns: [/\bmocha\b/i, /\bchoc(o|olate)\s*coffee\b/i],
    url: 'https://images.unsplash.com/photo-1578314675249-a6910f80cc4e?w=500&q=80',
  },
  {
    patterns: [/\bmacchiato\b/i],
    url: 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=500&q=80',
  },

  // Cold Coffees & Brews
  {
    patterns: [/\bcold\s*brew\b/i, /\bnitro\b/i],
    url: 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?w=500&q=80',
  },
  {
    patterns: [/\bcold\s*coffee\b/i, /\biced\s*coffee\b/i, /\bfrappe\b/i, /\bfrappuccino\b/i, /\bhazelnut\s*cold\b/i],
    url: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=500&q=80',
  },

  // Tea & Chai
  {
    patterns: [/\bchai\b/i, /\bmasala\s*chai\b/i, /\btea\b/i, /\bginger\s*tea\b/i, /\bcardamom\b/i, /\bkulhad\b/i],
    url: 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=500&q=80',
  },
  {
    patterns: [/\bgreen\s*tea\b/i, /\blemon\s*tea\b/i, /\bherbal\b/i, /\bchamomile\b/i],
    url: 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?w=500&q=80',
  },
  {
    patterns: [/\biced\s*tea\b/i, /\bpeach\s*tea\b/i],
    url: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=500&q=80',
  },

  // Hot Chocolate
  {
    patterns: [/\bhot\s*chocolate\b/i, /\bcocoa\b/i],
    url: 'https://images.unsplash.com/photo-1542990253-0d0f5be5f0ed?w=500&q=80',
  },

  // Fries & Sides
  {
    patterns: [/\bperi\s*peri\b/i, /\bspicy\s*fries\b/i, /\bloaded\s*fries\b/i, /\bcheesy\s*fries\b/i],
    url: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=500&q=80',
  },
  {
    patterns: [/\bfries\b/i, /\bfrench\s*fries\b/i, /\bfinger\s*chips\b/i, /\bwedges\b/i],
    url: 'https://images.unsplash.com/photo-1576107232684-1279f3908594?w=500&q=80',
  },
  {
    patterns: [/\bnachos\b/i, /\btortilla\b/i],
    url: 'https://images.unsplash.com/photo-1513456852971-30c0b8199d4d?w=500&q=80',
  },
  {
    patterns: [/\bgarlic\s*bread\b/i],
    url: 'https://images.unsplash.com/photo-1619535860434-ba1d8fa12536?w=500&q=80',
  },
  {
    patterns: [/\bmomo\b/i, /\bmomos\b/i, /\bdimsum\b/i, /\bdumpling\b/i],
    url: 'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?w=500&q=80',
  },
  {
    patterns: [/\bmaggi\b/i, /\bnoodle\b/i, /\bnoodles\b/i],
    url: 'https://images.unsplash.com/photo-1612927601601-6638404737ce?w=500&q=80',
  },

  // Sandwiches
  {
    patterns: [/\bpaneer\s*tikka\s*sandwich\b/i, /\bpaneer\s*sandwich\b/i],
    url: 'https://images.unsplash.com/photo-1509722747041-616f39b57569?w=500&q=80',
  },
  {
    patterns: [/\bcheese\s*sandwich\b/i, /\bcheese\s*toast\b/i, /\bchilli\s*cheese\b/i],
    url: 'https://images.unsplash.com/photo-1619096252214-efc6b45e2c72?w=500&q=80',
  },
  {
    patterns: [/\bsandwich\b/i, /\bclub\s*sandwich\b/i, /\bgrilled\s*sandwich\b/i, /\btoast\b/i],
    url: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=500&q=80',
  },

  // Burgers
  {
    patterns: [/\bburger\b/i, /\bcheeseburger\b/i, /\bveggie\s*burger\b/i, /\baloo\s*tikki\b/i],
    url: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&q=80',
  },

  // Pizzas
  {
    patterns: [/\bmargherita\b/i, /\bcheese\s*pizza\b/i],
    url: 'https://images.unsplash.com/photo-1604382354936-07c5d9983bd3?w=500&q=80',
  },
  {
    patterns: [/\bfarmhouse\b/i, /\bpizza\b/i, /\bpeppy\s*paneer\b/i, /\bveggie\s*pizza\b/i],
    url: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=500&q=80',
  },

  // Pastas
  {
    patterns: [/\balfredo\b/i, /\bwhite\s*sauce\b/i, /\bcreamy\s*pasta\b/i],
    url: 'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?w=500&q=80',
  },
  {
    patterns: [/\barrabiata\b/i, /\bred\s*sauce\b/i, /\bpasta\b/i, /\bpenne\b/i, /\bspaghetti\b/i],
    url: 'https://images.unsplash.com/photo-1621996346565-e3d5d6281691?w=500&q=80',
  },

  // Wraps & Rolls
  {
    patterns: [/\bwrap\b/i, /\broll\b/i, /\bkathi\b/i, /\bburrito\b/i, /\bfrankie\b/i],
    url: 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=500&q=80',
  },

  // Bakery & Desserts
  {
    patterns: [/\bcroissant\b/i],
    url: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=500&q=80',
  },
  {
    patterns: [/\bbrownie\b/i, /\bsizzling\s*brownie\b/i, /\bfudge\b/i],
    url: 'https://images.unsplash.com/photo-1564355808539-22fda35bed7e?w=500&q=80',
  },
  {
    patterns: [/\bwaffle\b/i, /\bpancake\b/i, /\bpancakes\b/i],
    url: 'https://images.unsplash.com/photo-1562376552-0d160a2f238d?w=500&q=80',
  },
  {
    patterns: [/\bcake\b/i, /\bpastry\b/i, /\bcheesecake\b/i, /\bred\s*velvet\b/i, /\bmuffin\b/i],
    url: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=500&q=80',
  },

  // Shakes & Smoothies
  {
    patterns: [/\bshake\b/i, /\bmilkshake\b/i, /\boreo\b/i, /\bthickshake\b/i],
    url: 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=500&q=80',
  },
  {
    patterns: [/\bsmoothie\b/i, /\bberry\b/i],
    url: 'https://images.unsplash.com/photo-1505252585461-04db1eb84625?w=500&q=80',
  },

  // Cold Beverages & Mocktails
  {
    patterns: [/\bmojito\b/i, /\bmocktail\b/i, /\bblue\s*lagoon\b/i, /\bcuracao\b/i],
    url: 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?w=500&q=80',
  },
  {
    patterns: [/\blemonade\b/i, /\blime\b/i, /\bsoda\b/i, /\bcooler\b/i, /\bjuice\b/i],
    url: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=500&q=80',
  },

  // Salads
  {
    patterns: [/\bsalad\b/i],
    url: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=500&q=80',
  },
];

// Fallback images based on category name
const CATEGORY_IMAGE_MAP: Record<string, string> = {
  'hot coffee': 'https://images.unsplash.com/photo-1577968897966-3d4325b36b61?w=500&q=80',
  'cold coffee': 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=500&q=80',
  'coffee': 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=500&q=80',
  'tea': 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=500&q=80',
  'chai': 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=500&q=80',
  'sides': 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=500&q=80',
  'sandwich': 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=500&q=80',
  'bakery': 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=500&q=80',
  'desserts': 'https://images.unsplash.com/photo-1564355808539-22fda35bed7e?w=500&q=80',
  'pizza': 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=500&q=80',
  'main course': 'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?w=500&q=80',
  'beverage': 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=500&q=80',
  'beverages': 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=500&q=80',
  'burger': 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&q=80',
  'burgers': 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&q=80',
  'pasta': 'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?w=500&q=80',
  'pastas': 'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?w=500&q=80',
  'shakes': 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=500&q=80',
  'mocktails': 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?w=500&q=80',
  'all': 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=500&q=80',
};

const DEFAULT_CAFE_ITEM_IMAGE = 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=500&q=80';

/**
 * Resolves the most specific, high-quality image URL for a given menu item.
 * 1. Checks item.image (if present and valid)
 * 2. Matches item.itemName against specific food/beverage photography
 * 3. Falls back to category-level photography
 * 4. Falls back to default cafe photography
 */
export const getMenuItemImage = (item: {
  image?: string | null;
  itemName?: string;
  categoryName?: string;
}): string => {
  // 1. If explicit valid image exists in DB
  if (item.image && typeof item.image === 'string' && item.image.trim().length > 5) {
    const trimmed = item.image.trim();
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('data:image/')) {
      return trimmed;
    }
  }

  const name = (item.itemName || '').trim();
  const category = (item.categoryName || '').trim().toLowerCase();

  // 2. Specific item name matching
  if (name.length > 0) {
    for (const entry of ITEM_NAME_IMAGE_MAP) {
      if (entry.patterns.some((p) => p.test(name))) {
        return entry.url;
      }
    }
  }

  // 3. Category match
  if (category && CATEGORY_IMAGE_MAP[category]) {
    return CATEGORY_IMAGE_MAP[category];
  }

  // 4. Partial category match
  for (const [key, url] of Object.entries(CATEGORY_IMAGE_MAP)) {
    if (category.includes(key)) {
      return url;
    }
  }

  // 5. Default fallback
  return DEFAULT_CAFE_ITEM_IMAGE;
};
