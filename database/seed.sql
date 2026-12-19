-- =========================================================
--  SEED DATA — run after schema.sql
--  All 31 menu items: menu_id 1-16 (dashboard baseline)
--                   + menu_id 101-115 (public page items)
-- =========================================================

INSERT INTO restaurant_menu (menu_id, name, name_en, name_am, category, base_price, description, tag, image) VALUES

-- ── 1. Ethiopian Heritage (menu_id 1-4) ──────────────────────────────────────
(1,  'Special Kitfo with Ayib & Gomen',       'Special Kitfo with Ayib & Gomen',       'ልዩ የክትፎ ፍላጎት ከአይብ እና ጎመን ጋር',         'traditional', 520,  'Finely minced lean beef warmed with spiced butter (niter kibbeh) and mitmita.',                                               'Chef Signature',    '/images/food_ethiopian.jpg'),
(2,  'Authentic Doro Wat with Injera',         'Authentic Doro Wat with Injera',         'የሀበሻ ዶሮ ወጥ ከእንቁላል ጋር',                 'traditional', 650,  'Slow-simmered chicken drumsticks in rich berbere sauce with hard-boiled eggs.',                                               'Traditional Favorite', '/images/food_ethiopian.jpg'),
(3,  'Shekla Tibs with Rosemary & Awaze',      'Shekla Tibs with Rosemary & Awaze',      'የሸክላ ጥብስ በሮዝመሪ እና አዋዜ',               'traditional', 480,  'Sizzling cubed beef cooked in clay pot with onions, peppers, and herbal butter.',                                             'Hot & Sizzling',    '/images/food_ethiopian.jpg'),
(4,  'Special Fasting Beyaynetu',              'Special Fasting Beyaynetu',              'የጾም በያይነቱ ልዩ ማዕድ',                     'traditional', 320,  'Vibrant platter of misir wat, shiro, gomen, atkilt, and fosolia on soft injera.',                                             'Healthy Vegan',     '/images/food_ethiopian.jpg'),

-- ── 2. Steaks & Tibs (menu_id 5-7) ──────────────────────────────────────────
(5,  'Prime Charbroiled Ribeye Steak',         'Prime Charbroiled Ribeye Steak',         'ፕራይም የላም ሪባይ ስቴክ',                    'steaks',      580,  'Charbroiled aged ribeye steak served with garlic herb butter and roasted potato wedges.',                                     'Premium Cut',       '/images/food_steak.jpg'),
(6,  'Tenderloin Beef Tibs with Garden Salad', 'Tenderloin Beef Tibs with Garden Salad', 'ስፔሻል የፍርፍር ጥብስ ከሰላጣ ጋር',              'steaks',      460,  'Juicy sautéed beef tenderloin cubes glazed with red wine reduction and jalapeños.',                                           'Bestseller',        '/images/food_steak.jpg'),
(7,  'Grilled Herb Chicken Fillet',            'Grilled Herb Chicken Fillet',            'በቅመማ ቅመም የተጠበሰ የዶሮ ፊሌ',               'steaks',      340,  'Marinated tender chicken breast grilled to perfection with steamed greens and rice.',                                         'Lean & Tender',     '/images/food_steak.jpg'),

-- ── 3. Modern Gourmet (menu_id 8-10) ─────────────────────────────────────────
(8,  'Creamy Fettuccine Carbonara',            'Creamy Fettuccine Carbonara',            'ክሬሚ ፈቱቺኒ ካርቦናራ ፓስታ',                 'modern',      290,  'Al dente pasta tossed in rich parmesan egg yolk cream sauce with beef bacon bits.',                                          'Classic Italian',   '/images/food_steak.jpg'),
(9,  'Stone-Baked Supreme Pizza',              'Stone-Baked Supreme Pizza',              'የድንጋይ ምድጃ ሱፕሪም ፒዛ',                   'modern',      380,  'Crispy thin crust topped with spiced tomato sauce, mozzarella, peppers, and olives.',                                        'Wood Fired',        '/images/food_steak.jpg'),
(10, 'Golden Gourmet Wagyu Burger',            'Golden Gourmet Wagyu Burger',            'ጎልደን ጎርሜት በርገር ከቺፕስ ጋር',              'modern',      310,  'Juicy artisan beef patty, cheddar, caramelized onions, and crisp fries.',                                                    'Chef Special',      '/images/food_steak.jpg'),

-- ── 4. Beverages & Bar (menu_id 11-14) ───────────────────────────────────────
(11, 'Golden Sunset Signature Cocktail',       'Golden Sunset Signature Cocktail',       'ጎልደን ሰንሴት ስፔሻል ኮክቴል',                'drinks',      220,  'Tropical blend of aged rum, passion fruit puree, mint leaves, and golden sparkle.',                                          'Signature Drink',   '/images/drink_cocktail.jpg'),
(12, 'Fresh Mango & Avocado Special Spris',    'Fresh Mango & Avocado Special Spris',    'ትኩስ የስፕሪስ ጁስ (ማንጎ እና አቮካዶ)',           'drinks',      140,  'Freshly extracted organic Ethiopian mango and avocado layered with pure lime.',                                              '100% Organic',      '/images/drink_cocktail.jpg'),
(13, 'Vintage Honey Wine (Tej)',               'Vintage Honey Wine (Tej)',               'ባህላዊ የንብ ማር ጠጅ',                       'drinks',      190,  'Naturally fermented pure highland honey wine served in traditional berele glass.',                                            'Heritage Wine',     '/images/drink_cocktail.jpg'),
(14, 'Traditional Ethiopian Coffee Ceremony',  'Traditional Ethiopian Coffee Ceremony',  'የጀበና ቡና ከዕጣን ጋር',                      'drinks',       90,  'Freshly roasted single-origin Yirgacheffe arabica brewed in clay jebena pot.',                                               'Fresh Roast',       '/images/drink_cocktail.jpg'),

-- ── 5. Desserts & Sweets (menu_id 15-16) ─────────────────────────────────────
(15, 'Classic Italian Tiramisu',               'Classic Italian Tiramisu',               'ክላሲክ ቲራሚሱ ኬክ',                        'desserts',    180,  'Espresso-soaked ladyfingers layered with mascarpone cream and cocoa dust.',                                                  'Sweet Finish',      '/images/food_steak.jpg'),
(16, 'Warm Chocolate Lava Cake',               'Warm Chocolate Lava Cake',               'ሞቅ ያለ ቸኮሌት ላቫ ኬክ',                    'desserts',    210,  'Decadent dark chocolate molten center served warm with vanilla bean gelato.',                                                'Molten Delight',    '/images/food_steak.jpg'),

-- ── 6. Steaks & Seafood — Public Page Items (menu_id 101-103) ────────────────
(101, 'A5 Miyazaki Wagyu Ribeye & Truffle',    'A5 Miyazaki Wagyu Ribeye & Truffle',    'ዋግዩ ስቴክ በትሩፍል ሶስ',                    'steaks',      185,  'Prime dry-aged Wagyu beef medallion served with black truffle reduction, microgreens, and roasted heirloom roots.',           'Chef Special',      '/images/food_steak.jpg'),
(102, 'Atlantic Salmon Fillet & Asparagus',    'Atlantic Salmon Fillet & Asparagus',    'የአትላንቲክ ሳልሞን ዓሳ ፊሌ',                  'steaks',       68,  'Crispy skin Atlantic salmon pan-seared with herb garlic butter, baby asparagus, and lemon emulsion.',                        'Seafood',           'https://images.unsplash.com/photo-1467003909585-2f8a72700288?auto=format&fit=crop&w=1200&q=80'),
(103, 'Special Tibs & Awaze',                  'Special Tibs & Awaze',                  'ስፔሻል ጥብስ ከአዋዜ ጋር',                    'steaks',      480,  'Tender prime beef cubes sautéed with onions, rosemary, and jalapeño peppers, served sizzling hot.',                           'Fresh & Hot',       '/images/food_steak.jpg'),

-- ── 7. Fine Dining & Modern Gourmet (menu_id 104-106) ────────────────────────
(104, 'Royal Sovereign Caviar & Brioche',      'Royal Sovereign Caviar & Brioche',      'ሮያል ካቪያር እና ብሪዮሽ',                    'modern',       52,  'Poached organic eggs, house-cured King salmon, saffron hollandaise, golden Ossetra caviar, brioche.',                        'Fine Dining',       'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&w=1200&q=80'),
(105, 'Italian Pasta al Pomodoro',             'Italian Pasta al Pomodoro',             'ጣሊያናዊ ፓስታ',                            'modern',      350,  'Classic al dente Italian pasta prepared with rich vine-ripened pomodoro sauce, aged parmesan cheese, and basil.',             'Fast Prep',         'https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=600&q=80'),
(106, 'Avocado Tartine & Poached Eggs',        'Avocado Tartine & Poached Eggs',        'አቮካዶ ታርቲን ከእንቁላል ጋር',                 'modern',       28,  'Artisan sourdough, smashed Hass avocado, free-range poached eggs, microgreens, and white truffle oil.',                       'Breakfast',         'https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=1200&q=80'),

-- ── 8. Ethiopian Heritage — Public Page Items (menu_id 107-109) ──────────────
(107, 'Royal Ethiopian Doro Wat Platter',      'Royal Ethiopian Doro Wat Platter',      'ንጉሣዊ የሆቴሉ ዶሮ ወጥ',                     'traditional', 500,  'Slow-cooked organic chicken stew seasoned with family Berbere, spiced clarified butter, boiled eggs, and fresh Injera.',      'Heritage',          '/images/food_ethiopian.jpg'),
(108, 'Special Kitfo Platter',                 'Special Kitfo Platter',                 'ልዩ የክትፎ ፍላጎት',                         'traditional', 450,  'Finely minced prime lean beef seasoned with spiced clarified butter, mitmita, and served with cottage cheese and kocho.',      'AI Pick',           'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=600&q=80'),
(109, 'Special Shekla Tibs & Awaze',           'Special Shekla Tibs & Awaze',           'ልዩ የሸክላ ጥብስ ከአዋዜ ጋር',                 'traditional', 340,  'Tender prime beef cubes sautéed with onions, rosemary, and jalapeño peppers, served in a fiery clay dish.',                   'Heritage',          'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=1200&q=80'),

-- ── 9. Beverages & Bar — Public Page Items (menu_id 110-115) ─────────────────
(110, 'Dom Pérignon Vintage 2013 Brut',        'Dom Pérignon Vintage 2013 Brut',        'ዶም ፔሪኞን የፈረንሳይ ሻምፓኝ',                 'drinks',      360,  'Épernay, Champagne, France. Crisp minerality, brioche nuances, exquisite effervescence.',                                    'Vintage Cellar',    '/images/drink_cocktail.jpg'),
(111, 'Château Margaux Premier Grand Cru 2015','Château Margaux Premier Grand Cru 2015','ሻቶ ማርጎ ቀይ ወይን',                        'drinks',      890,  'Bordeaux, France. Intense blackberry, violet, tobacco leaf, velvety silky tannins.',                                         'Vintage Cellar',    'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&w=1200&q=80'),
(112, 'Golden Sunset Smoked Bourbon Old Fashioned','Golden Sunset Smoked Bourbon Old Fashioned','ጎልደን ሳንሴት ልዩ ኮክቴል',           'drinks',       45,  'Artisanal aged bourbon infused with spiced bitters, flamed orange peel, and hickory smoke.',                                  'Craft Drinks',      'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?auto=format&fit=crop&w=1200&q=80'),
(113, 'Royal Ethiopian Coffee Ceremony',       'Royal Ethiopian Coffee Ceremony',       'ንጉሣዊ የቡና ፍላት ሥነ-ሥርዓት',               'drinks',       18,  'Authentic live roasted Yirgacheffe Arabica coffee brewed in traditional clay Jebena with frankincense aromatherapy.',         'Ceremony',          'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=1200&q=80'),
(114, 'Fresh Tropical Juice & Smoothie',       'Fresh Tropical Juice & Smoothie',       'የፍራፍሬ ጭማቂ',                            'drinks',      150,  'Freshly blended Hass avocado, organic mango, and sun-ripened papaya with a zest of lime.',                                   'Fresh Drink',       'https://images.unsplash.com/photo-1613478223719-2ab802602423?auto=format&fit=crop&w=600&q=80'),
(115, 'Golden Cocktail - 24k Gold',            'Golden Cocktail - 24k Gold',            'ወርቃማው ኤሊክሲር ኮክቴል',                   'drinks',      280,  'Handcrafted signature cocktail infused with 24-karat edible gold leaves and exotic tropical fruits.',                         '24k Gold',          '/images/drink_cocktail.jpg')

ON CONFLICT (menu_id) DO UPDATE SET
  name        = EXCLUDED.name,
  name_en     = EXCLUDED.name_en,
  name_am     = EXCLUDED.name_am,
  category    = EXCLUDED.category,
  base_price  = EXCLUDED.base_price,
  description = EXCLUDED.description,
  tag         = EXCLUDED.tag,
  image       = EXCLUDED.image;

-- Reset sequence so new manually-added items start from 116
SELECT setval(pg_get_serial_sequence('restaurant_menu', 'menu_id'), 116, false);

INSERT INTO room_types (name, description, base_price, capacity) VALUES
('Single', 'Standard single room', 1500, 1),
('Double', 'Double occupancy room', 2500, 2),
('VIP Suite', 'Luxury suite with pool view', 5000, 4)
ON CONFLICT DO NOTHING;

INSERT INTO rooms (room_number, room_type_id, status, floor_number) VALUES
('101', (SELECT room_type_id FROM room_types WHERE name = 'Single' LIMIT 1), 'Available', 1),
('102', (SELECT room_type_id FROM room_types WHERE name = 'Single' LIMIT 1), 'Available', 1),
('103', (SELECT room_type_id FROM room_types WHERE name = 'Single' LIMIT 1), 'Available', 1),
('104', (SELECT room_type_id FROM room_types WHERE name = 'Single' LIMIT 1), 'Available', 1),
('105', (SELECT room_type_id FROM room_types WHERE name = 'Single' LIMIT 1), 'Available', 1),
('201', (SELECT room_type_id FROM room_types WHERE name = 'Double' LIMIT 1), 'Available', 2),
('202', (SELECT room_type_id FROM room_types WHERE name = 'Double' LIMIT 1), 'Available', 2),
('203', (SELECT room_type_id FROM room_types WHERE name = 'Double' LIMIT 1), 'Available', 2),
('204', (SELECT room_type_id FROM room_types WHERE name = 'Double' LIMIT 1), 'Available', 2),
('205', (SELECT room_type_id FROM room_types WHERE name = 'Double' LIMIT 1), 'Available', 2),
('301', (SELECT room_type_id FROM room_types WHERE name = 'Double' LIMIT 1), 'Available', 3),
('302', (SELECT room_type_id FROM room_types WHERE name = 'Double' LIMIT 1), 'Available', 3),
('303', (SELECT room_type_id FROM room_types WHERE name = 'Double' LIMIT 1), 'Available', 3),
('304', (SELECT room_type_id FROM room_types WHERE name = 'Double' LIMIT 1), 'Available', 3),
('305', (SELECT room_type_id FROM room_types WHERE name = 'Double' LIMIT 1), 'Available', 3),
('412', (SELECT room_type_id FROM room_types WHERE name = 'VIP Suite' LIMIT 1), 'Available', 4),
('501', (SELECT room_type_id FROM room_types WHERE name = 'VIP Suite' LIMIT 1), 'Available', 5),
('PH-1', (SELECT room_type_id FROM room_types WHERE name = 'VIP Suite' LIMIT 1), 'Available', 6)
ON CONFLICT (room_number) DO NOTHING;

-- Sample dynamic-pricing rules: one holiday-specific, one general weekend rule
INSERT INTO ai_dynamic_pricing_rules (rule_name, target_date, traffic_level, price_multiplier) VALUES
('Meskel Holiday Surge', '2026-09-27', 'High', 1.35),
('Timket Holiday Surge', '2027-01-19', 'High', 1.35),
('General Weekend Rate', NULL, 'Medium', 1.15)
ON CONFLICT DO NOTHING;
