const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL?.includes('supabase') ? { rejectUnauthorized: false } : undefined,
});

// ============================================================
//  UNIFIED MENU CATALOG — All 31 items
//  menu_id 1-16  : Dashboard baseline (Ethiopian, Steaks,
//                  Modern Gourmet, Drinks, Desserts)
//  menu_id 101-115: Public page menu items (same categories)
// ============================================================
const UNIFIED_MENU_ITEMS = [
  // ── 1. Ethiopian Heritage ────────────────────────────────
  {
    menu_id: 1,
    name: 'Special Kitfo with Ayib & Gomen',
    name_en: 'Special Kitfo with Ayib & Gomen',
    name_am: 'ልዩ የክትፎ ፍላጎት ከአይብ እና ጎመን ጋር',
    category: 'traditional',
    base_price: 520,
    description: 'Finely minced lean beef warmed with spiced butter (niter kibbeh) and mitmita.',
    image: '/images/food_ethiopian.jpg',
    tag: 'Chef Signature',
  },
  {
    menu_id: 2,
    name: 'Authentic Doro Wat with Injera',
    name_en: 'Authentic Doro Wat with Injera',
    name_am: 'የሀበሻ ዶሮ ወጥ ከእንቁላል ጋር',
    category: 'traditional',
    base_price: 650,
    description: 'Slow-simmered chicken drumsticks in rich berbere sauce with hard-boiled eggs.',
    image: '/images/food_ethiopian.jpg',
    tag: 'Traditional Favorite',
  },
  {
    menu_id: 3,
    name: 'Shekla Tibs with Rosemary & Awaze',
    name_en: 'Shekla Tibs with Rosemary & Awaze',
    name_am: 'የሸክላ ጥብስ በሮዝመሪ እና አዋዜ',
    category: 'traditional',
    base_price: 480,
    description: 'Sizzling cubed beef cooked in clay pot with onions, peppers, and herbal butter.',
    image: '/images/food_ethiopian.jpg',
    tag: 'Hot & Sizzling',
  },
  {
    menu_id: 4,
    name: 'Special Fasting Beyaynetu',
    name_en: 'Special Fasting Beyaynetu',
    name_am: 'የጾም በያይነቱ ልዩ ማዕድ',
    category: 'traditional',
    base_price: 320,
    description: 'Vibrant platter of misir wat, shiro, gomen, atkilt, and fosolia on soft injera.',
    image: '/images/food_ethiopian.jpg',
    tag: 'Healthy Vegan',
  },

  // ── 2. Steaks & Tibs ─────────────────────────────────────
  {
    menu_id: 5,
    name: 'Prime Charbroiled Ribeye Steak',
    name_en: 'Prime Charbroiled Ribeye Steak',
    name_am: 'ፕራይም የላም ሪባይ ስቴክ',
    category: 'steaks',
    base_price: 580,
    description: 'Charbroiled aged ribeye steak served with garlic herb butter and roasted potato wedges.',
    image: '/images/food_steak.jpg',
    tag: 'Premium Cut',
  },
  {
    menu_id: 6,
    name: 'Tenderloin Beef Tibs with Garden Salad',
    name_en: 'Tenderloin Beef Tibs with Garden Salad',
    name_am: 'ስፔሻል የፍርፍር ጥብስ ከሰላጣ ጋር',
    category: 'steaks',
    base_price: 460,
    description: 'Juicy sautéed beef tenderloin cubes glazed with red wine reduction and jalapeños.',
    image: '/images/food_steak.jpg',
    tag: 'Bestseller',
  },
  {
    menu_id: 7,
    name: 'Grilled Herb Chicken Fillet',
    name_en: 'Grilled Herb Chicken Fillet',
    name_am: 'በቅመማ ቅመም የተጠበሰ የዶሮ ፊሌ',
    category: 'steaks',
    base_price: 340,
    description: 'Marinated tender chicken breast grilled to perfection with steamed greens and rice.',
    image: '/images/food_steak.jpg',
    tag: 'Lean & Tender',
  },

  // ── 3. Modern Gourmet ────────────────────────────────────
  {
    menu_id: 8,
    name: 'Creamy Fettuccine Carbonara',
    name_en: 'Creamy Fettuccine Carbonara',
    name_am: 'ክሬሚ ፈቱቺኒ ካርቦናራ ፓስታ',
    category: 'modern',
    base_price: 290,
    description: 'Al dente pasta tossed in rich parmesan egg yolk cream sauce with beef bacon bits.',
    image: '/images/food_steak.jpg',
    tag: 'Classic Italian',
  },
  {
    menu_id: 9,
    name: 'Stone-Baked Supreme Pizza',
    name_en: 'Stone-Baked Supreme Pizza',
    name_am: 'የድንጋይ ምድጃ ሱፕሪም ፒዛ',
    category: 'modern',
    base_price: 380,
    description: 'Crispy thin crust topped with spiced tomato sauce, mozzarella, peppers, and olives.',
    image: '/images/food_steak.jpg',
    tag: 'Wood Fired',
  },
  {
    menu_id: 10,
    name: 'Golden Gourmet Wagyu Burger',
    name_en: 'Golden Gourmet Wagyu Burger',
    name_am: 'ጎልደን ጎርሜት በርገር ከቺፕስ ጋር',
    category: 'modern',
    base_price: 310,
    description: 'Juicy artisan beef patty, cheddar, caramelized onions, and crisp fries.',
    image: '/images/food_steak.jpg',
    tag: 'Chef Special',
  },

  // ── 4. Beverages & Bar ───────────────────────────────────
  {
    menu_id: 11,
    name: 'Golden Sunset Signature Cocktail',
    name_en: 'Golden Sunset Signature Cocktail',
    name_am: 'ጎልደን ሰንሴት ስፔሻል ኮክቴል',
    category: 'drinks',
    base_price: 220,
    description: 'Tropical blend of aged rum, passion fruit puree, mint leaves, and golden sparkle.',
    image: '/images/drink_cocktail.jpg',
    tag: 'Signature Drink',
  },
  {
    menu_id: 12,
    name: 'Fresh Mango & Avocado Special Spris',
    name_en: 'Fresh Mango & Avocado Special Spris',
    name_am: 'ትኩስ የስፕሪስ ጁስ (ማንጎ እና አቮካዶ)',
    category: 'drinks',
    base_price: 140,
    description: 'Freshly extracted organic Ethiopian mango and avocado layered with pure lime.',
    image: '/images/drink_cocktail.jpg',
    tag: '100% Organic',
  },
  {
    menu_id: 13,
    name: 'Vintage Honey Wine (Tej)',
    name_en: 'Vintage Honey Wine (Tej)',
    name_am: 'ባህላዊ የንብ ማር ጠጅ',
    category: 'drinks',
    base_price: 190,
    description: 'Naturally fermented pure highland honey wine served in traditional berele glass.',
    image: '/images/drink_cocktail.jpg',
    tag: 'Heritage Wine',
  },
  {
    menu_id: 14,
    name: 'Traditional Ethiopian Coffee Ceremony',
    name_en: 'Traditional Ethiopian Coffee Ceremony',
    name_am: 'የጀበና ቡና ከዕጣን ጋር',
    category: 'drinks',
    base_price: 90,
    description: 'Freshly roasted single-origin Yirgacheffe arabica brewed in clay jebena pot.',
    image: '/images/drink_cocktail.jpg',
    tag: 'Fresh Roast',
  },

  // ── 5. Desserts & Sweets ─────────────────────────────────
  {
    menu_id: 15,
    name: 'Classic Italian Tiramisu',
    name_en: 'Classic Italian Tiramisu',
    name_am: 'ክላሲክ ቲራሚሱ ኬክ',
    category: 'desserts',
    base_price: 180,
    description: 'Espresso-soaked ladyfingers layered with mascarpone cream and cocoa dust.',
    image: '/images/food_steak.jpg',
    tag: 'Sweet Finish',
  },
  {
    menu_id: 16,
    name: 'Warm Chocolate Lava Cake',
    name_en: 'Warm Chocolate Lava Cake',
    name_am: 'ሞቅ ያለ ቸኮሌት ላቫ ኬክ',
    category: 'desserts',
    base_price: 210,
    description: 'Decadent dark chocolate molten center served warm with vanilla bean gelato.',
    image: '/images/food_steak.jpg',
    tag: 'Molten Delight',
  },

  // ── 6. Public Page — Steaks & Seafood ───────────────────
  {
    menu_id: 101,
    name: 'A5 Miyazaki Wagyu Ribeye & Truffle',
    name_en: 'A5 Miyazaki Wagyu Ribeye & Truffle',
    name_am: 'ዋግዩ ስቴክ በትሩፍል ሶስ',
    category: 'steaks',
    base_price: 185,
    description: 'Prime dry-aged Wagyu beef medallion served with black truffle reduction, microgreens, and roasted heirloom roots.',
    image: '/images/food_steak.jpg',
    tag: 'Chef Special',
  },
  {
    menu_id: 102,
    name: 'Atlantic Salmon Fillet & Asparagus',
    name_en: 'Atlantic Salmon Fillet & Asparagus',
    name_am: 'የአትላንቲክ ሳልሞን ዓሳ ፊሌ',
    category: 'steaks',
    base_price: 68,
    description: 'Crispy skin Atlantic salmon pan-seared with herb garlic butter, baby asparagus, and lemon emulsion.',
    image: 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?auto=format&fit=crop&w=1200&q=80',
    tag: 'Seafood',
  },
  {
    menu_id: 103,
    name: 'Special Tibs & Awaze',
    name_en: 'Special Tibs & Awaze',
    name_am: 'ስፔሻል ጥብስ ከአዋዜ ጋር',
    category: 'steaks',
    base_price: 480,
    description: 'Tender prime beef cubes sautéed with onions, rosemary, and jalapeño peppers, served sizzling hot.',
    image: '/images/food_steak.jpg',
    tag: 'Fresh & Hot',
  },

  // ── 7. Public Page — Fine Dining & Modern Gourmet ───────
  {
    menu_id: 104,
    name: 'Royal Sovereign Caviar & Brioche',
    name_en: 'Royal Sovereign Caviar & Brioche',
    name_am: 'ሮያል ካቪያር እና ብሪዮሽ',
    category: 'modern',
    base_price: 52,
    description: 'Poached organic eggs, house-cured King salmon, saffron hollandaise, golden Ossetra caviar, brioche.',
    image: 'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&w=1200&q=80',
    tag: 'Fine Dining',
  },
  {
    menu_id: 105,
    name: 'Italian Pasta al Pomodoro',
    name_en: 'Italian Pasta al Pomodoro',
    name_am: 'ጣሊያናዊ ፓስታ',
    category: 'modern',
    base_price: 350,
    description: 'Classic al dente Italian pasta prepared with rich vine-ripened pomodoro sauce, aged parmesan cheese, and basil.',
    image: 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=600&q=80',
    tag: 'Fast Prep',
  },
  {
    menu_id: 106,
    name: 'Avocado Tartine & Poached Eggs',
    name_en: 'Avocado Tartine & Poached Eggs',
    name_am: 'አቮካዶ ታርቲን ከእንቁላል ጋር',
    category: 'modern',
    base_price: 28,
    description: 'Artisan sourdough, smashed Hass avocado, free-range poached eggs, microgreens, and white truffle oil.',
    image: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=1200&q=80',
    tag: 'Breakfast',
  },

  // ── 8. Public Page — Ethiopian Heritage ─────────────────
  {
    menu_id: 107,
    name: 'Royal Ethiopian Doro Wat Platter',
    name_en: 'Royal Ethiopian Doro Wat Platter',
    name_am: 'ንጉሣዊ የሆቴሉ ዶሮ ወጥ',
    category: 'traditional',
    base_price: 500,
    description: 'Slow-cooked organic chicken stew seasoned with family Berbere, spiced clarified butter, boiled eggs, and fresh Injera.',
    image: '/images/food_ethiopian.jpg',
    tag: 'Heritage',
  },
  {
    menu_id: 108,
    name: 'Special Kitfo Platter',
    name_en: 'Special Kitfo Platter',
    name_am: 'ልዩ የክትፎ ፍላጎት',
    category: 'traditional',
    base_price: 450,
    description: 'Finely minced prime lean beef seasoned with spiced clarified butter, mitmita, and served with cottage cheese and kocho.',
    image: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=600&q=80',
    tag: 'AI Pick',
  },
  {
    menu_id: 109,
    name: 'Special Shekla Tibs & Awaze',
    name_en: 'Special Shekla Tibs & Awaze',
    name_am: 'ልዩ የሸክላ ጥብስ ከአዋዜ ጋር',
    category: 'traditional',
    base_price: 340,
    description: 'Tender prime beef cubes sautéed with onions, rosemary, and jalapeño peppers, served in a fiery clay dish.',
    image: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=1200&q=80',
    tag: 'Heritage',
  },

  // ── 9. Public Page — Beverages & Bar ────────────────────
  {
    menu_id: 110,
    name: 'Dom Pérignon Vintage 2013 Brut',
    name_en: 'Dom Pérignon Vintage 2013 Brut',
    name_am: 'ዶም ፔሪኞን የፈረንሳይ ሻምፓኝ',
    category: 'drinks',
    base_price: 360,
    description: 'Épernay, Champagne, France. Crisp minerality, brioche nuances, exquisite effervescence.',
    image: '/images/drink_cocktail.jpg',
    tag: 'Vintage Cellar',
  },
  {
    menu_id: 111,
    name: 'Château Margaux Premier Grand Cru 2015',
    name_en: 'Château Margaux Premier Grand Cru 2015',
    name_am: 'ሻቶ ማርጎ ቀይ ወይን',
    category: 'drinks',
    base_price: 890,
    description: 'Bordeaux, France. Intense blackberry, violet, tobacco leaf, velvety silky tannins.',
    image: 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&w=1200&q=80',
    tag: 'Vintage Cellar',
  },
  {
    menu_id: 112,
    name: 'Golden Sunset Smoked Bourbon Old Fashioned',
    name_en: 'Golden Sunset Smoked Bourbon Old Fashioned',
    name_am: 'ጎልደን ሳንሴት ልዩ ኮክቴል',
    category: 'drinks',
    base_price: 45,
    description: 'Artisanal aged bourbon infused with spiced bitters, flamed orange peel, and hickory smoke.',
    image: 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?auto=format&fit=crop&w=1200&q=80',
    tag: 'Craft Drinks',
  },
  {
    menu_id: 113,
    name: 'Royal Ethiopian Coffee Ceremony',
    name_en: 'Royal Ethiopian Coffee Ceremony',
    name_am: 'ንጉሣዊ የቡና ፍላት ሥነ-ሥርዓት',
    category: 'drinks',
    base_price: 18,
    description: 'Authentic live roasted Yirgacheffe Arabica coffee brewed in traditional clay Jebena with frankincense aromatherapy.',
    image: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=1200&q=80',
    tag: 'Ceremony',
  },
  {
    menu_id: 114,
    name: 'Fresh Tropical Juice & Smoothie',
    name_en: 'Fresh Tropical Juice & Smoothie',
    name_am: 'የፍራፍሬ ጭማቂ',
    category: 'drinks',
    base_price: 150,
    description: 'Freshly blended Hass avocado, organic mango, and sun-ripened papaya with a zest of lime.',
    image: 'https://images.unsplash.com/photo-1613478223719-2ab802602423?auto=format&fit=crop&w=600&q=80',
    tag: 'Fresh Drink',
  },
  {
    menu_id: 115,
    name: 'Golden Cocktail - 24k Gold',
    name_en: 'Golden Cocktail - 24k Gold',
    name_am: 'ወርቃማው ኤሊክሲር ኮክቴል',
    category: 'drinks',
    base_price: 280,
    description: 'Handcrafted signature cocktail infused with 24-karat edible gold leaves and exotic tropical fruits.',
    image: '/images/drink_cocktail.jpg',
    tag: '24k Gold',
  },
];

async function syncMenu() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Ensure columns name_en, name_am, image exist
    await client.query(`
      ALTER TABLE restaurant_menu 
        ADD COLUMN IF NOT EXISTS name_en VARCHAR(200),
        ADD COLUMN IF NOT EXISTS name_am VARCHAR(200),
        ADD COLUMN IF NOT EXISTS image TEXT;
    `);
    console.log('Columns verified/added successfully.');

    // 2. Clear old entries so we get a clean 31-item catalog
    await client.query('DELETE FROM restaurant_menu');
    console.log('Cleaned previous menu entries.');

    // 3. Insert all 31 unified items with canonical English categories
    for (const item of UNIFIED_MENU_ITEMS) {
      await client.query(`
        INSERT INTO restaurant_menu (menu_id, name, name_en, name_am, category, base_price, description, tag, image)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      `, [
        item.menu_id,
        item.name,
        item.name_en,
        item.name_am,
        item.category,
        item.base_price,
        item.description,
        item.tag,
        item.image,
      ]);
    }

    // 4. Reset sequence so new items get 116+
    await client.query(`
      SELECT setval(pg_get_serial_sequence('restaurant_menu', 'menu_id'), 116, false);
    `);

    await client.query('COMMIT');
    console.log(`\n✅ Successfully synced all ${UNIFIED_MENU_ITEMS.length} items into PostgreSQL!\n`);
    console.log('Category breakdown:');
    const cats = {};
    UNIFIED_MENU_ITEMS.forEach(i => { cats[i.category] = (cats[i.category] || 0) + 1; });
    Object.entries(cats).forEach(([k, v]) => console.log(`   ${k}: ${v} items`));
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error syncing menu:', error);
  } finally {
    client.release();
    await pool.end();
  }
}

syncMenu();
