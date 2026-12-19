import { Pool, PoolClient } from 'pg';
import dns from 'dns';
import dotenv from 'dotenv';
import bcrypt from 'bcrypt';
import fs from 'fs';
import path from 'path';

dns.setDefaultResultOrder('ipv4first');
dotenv.config();

const connectionString = process.env.DATABASE_URL;

// Enable SSL for any Supabase URL (both direct .supabase.co and pooler .pooler.supabase.com)
const isSupabase = !!connectionString && connectionString.includes('supabase');

const pool = new Pool({
  connectionString,
  ssl: isSupabase ? { rejectUnauthorized: false } : undefined,
  max: 20,
  min: 2,
  connectionTimeoutMillis: 20000,
  idleTimeoutMillis: 30000,
  keepAlive: true,
  statement_timeout: 30000,
});

pool.on('connect', () => {
  console.log('Database pool connected successfully!');
});

pool.on('error', (err) => {
  console.error('Unexpected pool error on idle client:', err.message);
});

// Seed default users and tables if empty
async function seedDefaultUsers(client: PoolClient | Pool) {
  try {
    const tableCheck = await client.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'users'
      );
    `);

    // Ensure core schema exists even on cloud hosts where ../database/schema.sql is outside rootDir
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        user_id SERIAL PRIMARY KEY,
        full_name VARCHAR(100) NOT NULL,
        email VARCHAR(100) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        role VARCHAR(50) NOT NULL,
        phone_number VARCHAR(20),
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS room_types (
        room_type_id SERIAL PRIMARY KEY,
        name VARCHAR(50) UNIQUE NOT NULL,
        description TEXT,
        base_price DECIMAL(10,2) NOT NULL,
        capacity INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS rooms (
        room_id SERIAL PRIMARY KEY,
        room_number VARCHAR(20) UNIQUE NOT NULL,
        room_type_id INT REFERENCES room_types(room_type_id) ON DELETE CASCADE,
        status VARCHAR(30) DEFAULT 'Available',
        floor_number INT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS guests (
        guest_id SERIAL PRIMARY KEY,
        full_name VARCHAR(100) NOT NULL,
        email VARCHAR(100),
        phone_number VARCHAR(20) NOT NULL,
        password_hash VARCHAR(255),
        failed_login_attempts INT DEFAULT 0,
        locked_until TIMESTAMP,
        identification_type VARCHAR(50),
        identification_number VARCHAR(100) UNIQUE,
        id_front_image TEXT,
        id_back_image TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS reservations (
        reservation_id SERIAL PRIMARY KEY,
        guest_id INT REFERENCES guests(guest_id) ON DELETE CASCADE,
        room_id INT REFERENCES rooms(room_id) ON DELETE SET NULL,
        check_in_date TIMESTAMP NOT NULL,
        check_out_date TIMESTAMP NOT NULL,
        status VARCHAR(30) DEFAULT 'Pending',
        total_amount DECIMAL(10,2) NOT NULL,
        notes TEXT,
        guests_count INT DEFAULT 1,
        id_front_image TEXT,
        id_back_image TEXT,
        created_by INT REFERENCES users(user_id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS payments (
        payment_id SERIAL PRIMARY KEY,
        reservation_id INT REFERENCES reservations(reservation_id) ON DELETE CASCADE,
        amount DECIMAL(10,2) NOT NULL,
        payment_method VARCHAR(50) NOT NULL,
        payment_status VARCHAR(30) DEFAULT 'Pending',
        transaction_reference VARCHAR(100) UNIQUE,
        paid_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS housekeeping (
        task_id SERIAL PRIMARY KEY,
        room_id INT REFERENCES rooms(room_id) ON DELETE CASCADE,
        assigned_to INT REFERENCES users(user_id) ON DELETE SET NULL,
        task_status VARCHAR(30) DEFAULT 'Pending',
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS restaurant_menu (
        menu_id SERIAL PRIMARY KEY,
        name VARCHAR(150) NOT NULL,
        name_en VARCHAR(200),
        name_am VARCHAR(200),
        category VARCHAR(100) NOT NULL,
        base_price DECIMAL(10,2) NOT NULL,
        description TEXT,
        tag VARCHAR(100),
        image TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS pos_orders (
        order_id SERIAL PRIMARY KEY,
        reservation_id INT REFERENCES reservations(reservation_id) ON DELETE CASCADE,
        item_name VARCHAR(100) NOT NULL,
        quantity INT NOT NULL,
        unit_price DECIMAL(10,2) NOT NULL,
        total_price DECIMAL(10,2) GENERATED ALWAYS AS (quantity * unit_price) STORED,
        order_status VARCHAR(30) DEFAULT 'Pending',
        ordered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS service_requests (
        id SERIAL PRIMARY KEY,
        room_number VARCHAR(50) NOT NULL,
        service_type VARCHAR(100) NOT NULL,
        description TEXT,
        status VARCHAR(50) DEFAULT 'Pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    await client.query(`ALTER TABLE reservations ADD COLUMN IF NOT EXISTS notes TEXT;`).catch(() => {});
    await client.query(`ALTER TABLE reservations ADD COLUMN IF NOT EXISTS guests_count INT DEFAULT 1;`).catch(() => {});
    await client.query(`ALTER TABLE reservations ADD COLUMN IF NOT EXISTS id_front_image TEXT;`).catch(() => {});
    await client.query(`ALTER TABLE reservations ADD COLUMN IF NOT EXISTS id_back_image TEXT;`).catch(() => {});

    if (!tableCheck.rows[0].exists) {
      console.log('Users table was missing; core schema initialized.');
      const seedPath = path.join(__dirname, '../../../database/seed.sql');
      if (fs.existsSync(seedPath)) {
        const seedSql = fs.readFileSync(seedPath, 'utf8');
        await client.query(seedSql);
        console.log('Seed data inserted successfully.');
      }
    }

    // Allow all ERP & Guest roles (drop legacy restrictive CHECK constraint if present)
    await client.query(`ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;`).catch(() => {});
    // Ensure guests table supports guest account authentication & 24h lockout
    await client.query(`ALTER TABLE guests ADD COLUMN IF NOT EXISTS password_hash VARCHAR(255);`).catch(() => {});
    await client.query(`ALTER TABLE guests ADD COLUMN IF NOT EXISTS failed_login_attempts INT DEFAULT 0;`).catch(() => {});
    await client.query(`ALTER TABLE guests ADD COLUMN IF NOT EXISTS locked_until TIMESTAMP;`).catch(() => {});

    // Migrate any legacy Guest rows from `users` into `guests` so guests are stored ONLY in `guests`
    await client.query(`
      INSERT INTO guests (full_name, email, phone_number, password_hash)
      SELECT u.full_name, LOWER(u.email), COALESCE(u.phone_number, 'N/A'), u.password_hash
      FROM users u
      WHERE LOWER(u.role) = 'guest'
        AND NOT EXISTS (
          SELECT 1 FROM guests g WHERE LOWER(COALESCE(g.email, '')) = LOWER(u.email)
        );
    `).catch(() => {});
    await client.query(`DELETE FROM users WHERE LOWER(role) = 'guest';`).catch(() => {});

    const hash1 = await bcrypt.hash('password123', 10);
    const demoSeedUsers = [
      { full_name: 'System Admin', email: 'admin@goldenhotel.com', role: 'Super Admin', phone: '+251911000000' },
      { full_name: 'Hotel Manager', email: 'manager@goldenhotel.com', role: 'Hotel Manager', phone: '+251911000001' },
      { full_name: 'Front Desk', email: 'receptionist@goldenhotel.com', role: 'Receptionist', phone: '+251911000002' },
      { full_name: 'Head Accountant', email: 'accountant@goldenhotel.com', role: 'Accountant', phone: '+251911000004' },
      { full_name: 'Housekeeping Lead', email: 'housekeeping@goldenhotel.com', role: 'Housekeeping', phone: '+251911000005' },
      { full_name: 'Restaurant Manager', email: 'restaurant@goldenhotel.com', role: 'Restaurant Manager', phone: '+251911000006' },
      { full_name: 'Kitchen Chef (KDS)', email: 'kitchen@goldenhotel.com', role: 'Kitchen', phone: '+251915600506' },
      { full_name: 'Abebe Bikila (Waiter)', email: 'waiter@goldenhotel.com', role: 'Waiter', phone: '+251915600507' },
      { full_name: 'HR Manager', email: 'hr@goldenhotel.com', role: 'HR Manager', phone: '+251911000007' },
      { full_name: 'Security Officer', email: 'security@goldenhotel.com', role: 'Security', phone: '+251911000008' },
    ];
    for (const u of demoSeedUsers) {
      await client.query(
        `INSERT INTO users (full_name, email, password_hash, role, phone_number, is_active)
         VALUES ($1, $2, $3, $4, $5, TRUE)
         ON CONFLICT (email) DO NOTHING`,
        [u.full_name, u.email, hash1, u.role, u.phone]
      ).catch((err: any) => console.error('Seed user warning:', err.message));
    }

    // Seed demo guest in `guests` table only
    const guestCheck = await client.query(`SELECT guest_id FROM guests WHERE LOWER(COALESCE(email, '')) = 'guest@goldenhotel.com' LIMIT 1`).catch(() => ({ rows: [] as any[] }));
    if (guestCheck.rows.length === 0) {
      await client.query(
        `INSERT INTO guests (full_name, email, phone_number, password_hash)
         VALUES ('Hotel Guest', 'guest@goldenhotel.com', '+251911000009', $1)`,
        [hash1]
      ).catch(() => {});
    }

    try {
      const roomTypesCheck = await client.query('SELECT COUNT(*) FROM room_types');
      if (Number(roomTypesCheck.rows[0].count) === 0) {
        await client.query(`
          INSERT INTO room_types (name, description, base_price, capacity) VALUES
          ('Single', 'Standard single room', 1500.00, 1),
          ('Double', 'Double occupancy room', 2500.00, 2),
          ('VIP Suite', 'Luxury suite with pool view', 5000.00, 4)
          ON CONFLICT (name) DO NOTHING;
        `);
      }

      const roomsCheck = await client.query('SELECT COUNT(*) FROM rooms');
      if (Number(roomsCheck.rows[0].count) < 18) {
        await client.query(`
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
        `);
        console.log('All 18 default rooms ensured successfully!');
      }
    } catch (roomSeedErr: any) {
      console.error('Room seeding error:', roomSeedErr.message);
    }

    try {
      const menuCheck = await client.query('SELECT COUNT(*) FROM restaurant_menu');
      if (Number(menuCheck.rows[0].count) < 31) {
        await client.query(`
          INSERT INTO restaurant_menu (menu_id, name, name_en, name_am, category, base_price, description, tag, image) VALUES
          (1,  'Special Kitfo with Ayib & Gomen',       'Special Kitfo with Ayib & Gomen',       'ልዩ የክትፎ ፍላጎት ከአይብ እና ጎመን ጋር',         'traditional', 520,  'Finely minced lean beef warmed with spiced butter (niter kibbeh) and mitmita.', 'Chef Signature', '/images/food_ethiopian.jpg'),
          (2,  'Authentic Doro Wat with Injera',         'Authentic Doro Wat with Injera',         'የሀበሻ ዶሮ ወጥ ከእንቁላል ጋር',                 'traditional', 650,  'Slow-simmered chicken drumsticks in rich berbere sauce with hard-boiled eggs.', 'Traditional Favorite', '/images/food_ethiopian.jpg'),
          (3,  'Shekla Tibs with Rosemary & Awaze',      'Shekla Tibs with Rosemary & Awaze',      'የሸክላ ጥብስ በሮዝመሪ እና አዋዜ',               'traditional', 480,  'Sizzling cubed beef cooked in clay pot with onions, peppers, and herbal butter.', 'Hot & Sizzling', '/images/food_ethiopian.jpg'),
          (4,  'Special Fasting Beyaynetu',              'Special Fasting Beyaynetu',              'የጾም በያይነቱ ልዩ ማዕድ',                     'traditional', 320,  'Vibrant platter of misir wat, shiro, gomen, atkilt, and fosolia on soft injera.', 'Healthy Vegan', '/images/food_ethiopian.jpg'),
          (5,  'Prime Charbroiled Ribeye Steak',         'Prime Charbroiled Ribeye Steak',         'ፕራይም የላም ሪባይ ስቴክ',                    'steaks',      580,  'Charbroiled aged ribeye steak served with garlic herb butter and roasted potato wedges.', 'Premium Cut', '/images/food_steak.jpg'),
          (6,  'Tenderloin Beef Tibs with Garden Salad', 'Tenderloin Beef Tibs with Garden Salad', 'ስፔሻል የፍርፍር ጥብስ ከሰላጣ ጋር',              'steaks',      460,  'Juicy sautéed beef tenderloin cubes glazed with red wine reduction and jalapeños.', 'Bestseller', '/images/food_steak.jpg'),
          (7,  'Grilled Herb Chicken Fillet',            'Grilled Herb Chicken Fillet',            'በቅመማ ቅመም የተጠበሰ የዶሮ ፊሌ',               'steaks',      340,  'Marinated tender chicken breast grilled to perfection with steamed greens and rice.', 'Lean & Tender', '/images/food_steak.jpg'),
          (8,  'Creamy Fettuccine Carbonara',            'Creamy Fettuccine Carbonara',            'ክሬሚ ፈቱቺኒ ካርቦናራ ፓስታ',                 'modern',      290,  'Al dente pasta tossed in rich parmesan egg yolk cream sauce with beef bacon bits.', 'Classic Italian', '/images/food_steak.jpg'),
          (9,  'Stone-Baked Supreme Pizza',              'Stone-Baked Supreme Pizza',              'የድንጋይ ምድጃ ሱፕሪም ፒዛ',                   'modern',      380,  'Crispy thin crust topped with spiced tomato sauce, mozzarella, peppers, and olives.', 'Wood Fired', '/images/food_steak.jpg'),
          (10, 'Golden Gourmet Wagyu Burger',            'Golden Gourmet Wagyu Burger',            'ጎልደን ጎርሜት በርገር ከቺፕስ ጋር',              'modern',      310,  'Juicy artisan beef patty, cheddar, caramelized onions, and crisp fries.', 'Chef Special', '/images/food_steak.jpg'),
          (11, 'Golden Sunset Signature Cocktail',       'Golden Sunset Signature Cocktail',       'ጎልደን ሰንሴት ስፔሻል ኮክቴል',                'drinks',      220,  'Tropical blend of aged rum, passion fruit puree, mint leaves, and golden sparkle.', 'Signature Drink', '/images/drink_cocktail.jpg'),
          (12, 'Fresh Mango & Avocado Special Spris',    'Fresh Mango & Avocado Special Spris',    'ትኩስ የስፕሪስ ጁስ (ማንጎ እና አቮካዶ)',           'drinks',      140,  'Freshly extracted organic Ethiopian mango and avocado layered with pure lime.', '100% Organic', '/images/drink_cocktail.jpg'),
          (13, 'Vintage Honey Wine (Tej)',               'Vintage Honey Wine (Tej)',               'ባህላዊ የንብ ማር ጠጅ',                       'drinks',      190,  'Naturally fermented pure highland honey wine served in traditional berele glass.', 'Heritage Wine', '/images/drink_cocktail.jpg'),
          (14, 'Traditional Ethiopian Coffee Ceremony',  'Traditional Ethiopian Coffee Ceremony',  'የጀበና ቡና ከዕጣን ጋር',                      'drinks',       90,  'Freshly roasted single-origin Yirgacheffe arabica brewed in clay jebena pot.', 'Fresh Roast', '/images/drink_cocktail.jpg'),
          (15, 'Classic Italian Tiramisu',               'Classic Italian Tiramisu',               'ክላሲክ ቲራሚሱ ኬክ',                        'desserts',    180,  'Espresso-soaked ladyfingers layered with mascarpone cream and cocoa dust.', 'Sweet Finish', '/images/food_steak.jpg'),
          (16, 'Warm Chocolate Lava Cake',               'Warm Chocolate Lava Cake',               'ሞቅ ያለ ቸኮሌት ላቫ ኬክ',                    'desserts',    210,  'Decadent dark chocolate molten center served warm with vanilla bean gelato.', 'Molten Delight', '/images/food_steak.jpg'),
          (101, 'A5 Miyazaki Wagyu Ribeye & Truffle',    'A5 Miyazaki Wagyu Ribeye & Truffle',    'ዋግዩ ስቴክ በትሩፍል ሶስ',                    'steaks',      185,  'Prime dry-aged Wagyu beef medallion served with black truffle reduction, microgreens, and roasted heirloom roots.', 'Chef Special', '/images/food_steak.jpg'),
          (102, 'Atlantic Salmon Fillet & Asparagus',    'Atlantic Salmon Fillet & Asparagus',    'የአትላንቲክ ሳልሞን ዓሳ ፊሌ',                  'steaks',       68,  'Crispy skin Atlantic salmon pan-seared with herb garlic butter, baby asparagus, and lemon emulsion.', 'Seafood', 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?auto=format&fit=crop&w=1200&q=80'),
          (103, 'Special Tibs & Awaze',                  'Special Tibs & Awaze',                  'ስፔሻል ጥብስ ከአዋዜ ጋር',                    'steaks',      480,  'Tender prime beef cubes sautéed with onions, rosemary, and jalapeño peppers, served sizzling hot.', 'Fresh & Hot', '/images/food_steak.jpg'),
          (104, 'Royal Sovereign Caviar & Brioche',      'Royal Sovereign Caviar & Brioche',      'ሮያል ካቪያር እና ብሪዮሽ',                    'modern',       52,  'Poached organic eggs, house-cured King salmon, saffron hollandaise, golden Ossetra caviar, brioche.', 'Fine Dining', 'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&w=1200&q=80'),
          (105, 'Italian Pasta al Pomodoro',             'Italian Pasta al Pomodoro',             'ጣሊያናዊ ፓስታ',                            'modern',      350,  'Classic al dente Italian pasta prepared with rich vine-ripened pomodoro sauce, aged parmesan cheese, and basil.', 'Fast Prep', 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=600&q=80'),
          (106, 'Avocado Tartine & Poached Eggs',        'Avocado Tartine & Poached Eggs',        'አቮካዶ ታርቲን ከእንቁላል ጋር',                 'modern',       28,  'Artisan sourdough, smashed Hass avocado, free-range poached eggs, microgreens, and white truffle oil.', 'Breakfast', 'https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=1200&q=80'),
          (107, 'Royal Ethiopian Doro Wat Platter',      'Royal Ethiopian Doro Wat Platter',      'ንጉሣዊ የሆቴሉ ዶሮ ወጥ',                     'traditional', 500,  'Slow-cooked organic chicken stew seasoned with family Berbere, spiced clarified butter, boiled eggs, and fresh Injera.', 'Heritage', '/images/food_ethiopian.jpg'),
          (108, 'Special Kitfo Platter',                 'Special Kitfo Platter',                 'ልዩ የክትፎ ፍላጎት',                         'traditional', 450,  'Finely minced prime lean beef seasoned with spiced clarified butter, mitmita, and served with cottage cheese and kocho.', 'AI Pick', 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=600&q=80'),
          (109, 'Special Shekla Tibs & Awaze',           'Special Shekla Tibs & Awaze',           'ልዩ የሸክላ ጥብስ ከአዋዜ ጋር',                 'traditional', 340,  'Tender prime beef cubes sautéed with onions, rosemary, and jalapeño peppers, served in a fiery clay dish.', 'Heritage', 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=1200&q=80'),
          (110, 'Dom Pérignon Vintage 2013 Brut',        'Dom Pérignon Vintage 2013 Brut',        'ዶም ፔሪኞን የፈረንሳይ ሻምፓኝ',                 'drinks',      360,  'Épernay, Champagne, France. Crisp minerality, brioche nuances, exquisite effervescence.', 'Vintage Cellar', '/images/drink_cocktail.jpg'),
          (111, 'Château Margaux Premier Grand Cru 2015','Château Margaux Premier Grand Cru 2015','ሻቶ ማርጎ ቀይ ወይን',                        'drinks',      890,  'Bordeaux, France. Intense blackberry, violet, tobacco leaf, velvety silky tannins.', 'Vintage Cellar', 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&w=1200&q=80'),
          (112, 'Golden Sunset Smoked Bourbon Old Fashioned','Golden Sunset Smoked Bourbon Old Fashioned','ጎልደን ሳንሴት ልዩ ኮክቴል',           'drinks',       45,  'Artisanal aged bourbon infused with spiced bitters, flamed orange peel, and hickory smoke.', 'Craft Drinks', 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?auto=format&fit=crop&w=1200&q=80'),
          (113, 'Royal Ethiopian Coffee Ceremony',       'Royal Ethiopian Coffee Ceremony',       'ንጉሣዊ የቡና ፍላት ሥነ-ሥርዓት',               'drinks',       18,  'Authentic live roasted Yirgacheffe Arabica coffee brewed in traditional clay Jebena with frankincense aromatherapy.', 'Ceremony', 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=1200&q=80'),
          (114, 'Fresh Tropical Juice & Smoothie',       'Fresh Tropical Juice & Smoothie',       'የፍራፍሬ ጭማቂ',                            'drinks',      150,  'Freshly blended Hass avocado, organic mango, and sun-ripened papaya with a zest of lime.', 'Fresh Drink', 'https://images.unsplash.com/photo-1613478223719-2ab802602423?auto=format&fit=crop&w=600&q=80'),
          (115, 'Golden Cocktail - 24k Gold',            'Golden Cocktail - 24k Gold',            'ወርቃማው ኤሊክሲር ኮክቴል',                   'drinks',      280,  'Handcrafted signature cocktail infused with 24-karat edible gold leaves and exotic tropical fruits.', '24k Gold', '/images/drink_cocktail.jpg')
          ON CONFLICT (menu_id) DO NOTHING;
        `);
        await client.query(`SELECT setval(pg_get_serial_sequence('restaurant_menu', 'menu_id'), 116, false);`).catch(() => {});
        console.log('All 31 restaurant menu items ensured in Supabase!');
      }
    } catch (menuSeedErr: any) {
      console.error('Menu seeding error:', menuSeedErr.message);
    }

    // Ensure no room is stuck as 'Occupied' without an active guest reservation
    await client.query(`
      UPDATE rooms r
      SET status = 'Available'
      WHERE r.status = 'Occupied'
        AND NOT EXISTS (
          SELECT 1 FROM reservations res
          WHERE res.room_id = r.room_id
            AND res.status IN ('Confirmed', 'Checked-In')
        );
    `).catch(() => {});

    // Ensure complaints table exists
    await client.query(`
      CREATE TABLE IF NOT EXISTS complaints (
        complaint_id     SERIAL PRIMARY KEY,
        guest_name       VARCHAR(100) NOT NULL,
        room_number      VARCHAR(20),
        category         VARCHAR(50) NOT NULL,
        description      TEXT NOT NULL,
        priority         VARCHAR(20) DEFAULT 'Medium',
        status           VARCHAR(30) DEFAULT 'Open',
        assigned_to      VARCHAR(100),
        resolution_notes TEXT,
        created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Ensure notifications table exists — cross-device hotel broadcast system
    await client.query(`
      CREATE TABLE IF NOT EXISTS notifications (
        notification_id  SERIAL PRIMARY KEY,
        id               VARCHAR(100) UNIQUE,
        type             VARCHAR(20)  DEFAULT 'info',
        category         VARCHAR(50)  DEFAULT 'general',
        title            VARCHAR(255) NOT NULL,
        message          TEXT         NOT NULL,
        target_roles     TEXT[]       DEFAULT '{}',
        is_read          BOOLEAN      DEFAULT FALSE,
        created_at       TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);
    await client.query(`ALTER TABLE notifications ADD COLUMN IF NOT EXISTS id VARCHAR(100);`);
    await client.query(`ALTER TABLE notifications ADD COLUMN IF NOT EXISTS type VARCHAR(20) DEFAULT 'info';`);
    await client.query(`ALTER TABLE notifications ADD COLUMN IF NOT EXISTS category VARCHAR(50) DEFAULT 'general';`);
    await client.query(`ALTER TABLE notifications ADD COLUMN IF NOT EXISTS target_roles TEXT[] DEFAULT '{}';`);
    await client.query(`CREATE UNIQUE INDEX IF NOT EXISTS idx_notifications_id ON notifications(id);`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_notifications_created ON notifications(created_at DESC);`);
    console.log('✅ notifications table ensured in PostgreSQL.');

    // KDS: Add kds_status, kds_category, and table_number columns if missing
    await client.query(`
      ALTER TABLE pos_orders 
        ADD COLUMN IF NOT EXISTS kds_status TEXT NOT NULL DEFAULT 'Pending',
        ADD COLUMN IF NOT EXISTS kds_category TEXT DEFAULT 'Food',
        ADD COLUMN IF NOT EXISTS ticket_number TEXT,
        ADD COLUMN IF NOT EXISTS special_notes TEXT,
        ADD COLUMN IF NOT EXISTS prep_time_minutes INTEGER DEFAULT 15,
        ADD COLUMN IF NOT EXISTS table_number TEXT,
        ADD COLUMN IF NOT EXISTS waiter_name TEXT,
        ADD COLUMN IF NOT EXISTS waiter_id TEXT;

      CREATE TABLE IF NOT EXISTS waiter_shifts (
        shift_id SERIAL PRIMARY KEY,
        waiter_name TEXT NOT NULL,
        waiter_id TEXT,
        shift_type TEXT NOT NULL DEFAULT 'Morning',
        opening_cash NUMERIC DEFAULT 0,
        closing_cash NUMERIC DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'Active',
        started_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        ended_at TIMESTAMP WITH TIME ZONE,
        notes TEXT
      );

      CREATE TABLE IF NOT EXISTS payment_receipts (
        receipt_id SERIAL PRIMARY KEY,
        reference VARCHAR(120) UNIQUE NOT NULL,
        receipt_type VARCHAR(100) DEFAULT 'Dining & Beverage Receipt',
        guest_name VARCHAR(150) DEFAULT 'Golden Guest',
        guest_email VARCHAR(150),
        guest_phone VARCHAR(80),
        location VARCHAR(150),
        payment_method VARCHAR(100) NOT NULL,
        payment_reference VARCHAR(150),
        telebirr_reference VARCHAR(150),
        status_label VARCHAR(100) DEFAULT 'Paid',
        subtotal NUMERIC DEFAULT 0,
        vat NUMERIC DEFAULT 0,
        service_charge NUMERIC DEFAULT 0,
        total NUMERIC DEFAULT 0,
        currency VARCHAR(20) DEFAULT 'ETB',
        items_json JSONB DEFAULT '[]'::jsonb,
        verified_by VARCHAR(150),
        verified_at TIMESTAMP WITH TIME ZONE,
        issued_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `).catch(() => {});

  } catch (err: any) {
    console.error('Error during auto-seeding:', err.message);
  }
}

// In-Memory Database Fallback for offline mode / DNS failure
class MemoryStore {
  private users: any[] = [];
  private roomTypes: any[] = [];
  private rooms: any[] = [];
  private guests: any[] = [];
  private reservations: any[] = [];
  private posOrders: any[] = [];
  private menu: any[] = [];
  private pricingRules: any[] = [];
  private serviceRequests: any[] = [];
  private complaints: any[] = [];
  private notifications: any[] = [];
  private paymentReceipts: any[] = [];

  constructor() {
    this.init();
  }

  private async init() {
    const hash = await bcrypt.hash('password123', 10);
    const hashDev = await bcrypt.hash('deve670!123', 10);

    this.users = [
      { user_id: 1, full_name: 'Hotel Manager', email: 'manager@goldenhotel.com', password_hash: hash, role: 'Hotel Manager', is_active: true },
      { user_id: 2, full_name: 'System Admin', email: 'admin@goldenhotel.com', password_hash: hash, role: 'Super Admin', is_active: true },
      { user_id: 3, full_name: 'Front Desk', email: 'receptionist@goldenhotel.com', password_hash: hash, role: 'Receptionist', is_active: true },
      { user_id: 4, full_name: 'Dev Manager', email: 'manager@goldenhotel.com', password_hash: hashDev, role: 'Hotel Manager', is_active: true },
      { user_id: 5, full_name: 'Head Accountant', email: 'accountant@goldenhotel.com', password_hash: hash, role: 'Accountant', is_active: true },
      { user_id: 6, full_name: 'Housekeeping Lead', email: 'housekeeping@goldenhotel.com', password_hash: hash, role: 'Housekeeping', is_active: true },
      { user_id: 7, full_name: 'Restaurant Manager', email: 'restaurant@goldenhotel.com', password_hash: hash, role: 'Restaurant Manager', is_active: true },
      { user_id: 8, full_name: 'Kitchen Chef (KDS)', email: 'kitchen@goldenhotel.com', password_hash: hash, role: 'Kitchen', is_active: true },
      { user_id: 9, full_name: 'Abebe Bikila (Waiter)', email: 'waiter@goldenhotel.com', password_hash: hash, role: 'Waiter', is_active: true },
      { user_id: 10, full_name: 'HR Manager', email: 'hr@goldenhotel.com', password_hash: hash, role: 'HR Manager', is_active: true },
      { user_id: 11, full_name: 'Security Officer', email: 'security@goldenhotel.com', password_hash: hash, role: 'Security', is_active: true },
      { user_id: 12, full_name: 'Hotel Guest', email: 'guest@goldenhotel.com', password_hash: hash, role: 'Guest', is_active: true }
    ];

    this.roomTypes = [
      { room_type_id: 1, name: 'Single', description: 'Standard single room', base_price: '1500.00', capacity: 1 },
      { room_type_id: 2, name: 'Double', description: 'Double occupancy room', base_price: '2500.00', capacity: 2 },
      { room_type_id: 3, name: 'VIP Suite', description: 'Luxury suite with pool view', base_price: '5000.00', capacity: 4 },
    ];

    this.rooms = [
      { room_id: 1, room_number: '101', room_type_id: 1, status: 'Available', floor_number: 1, room_type_name: 'Single', base_price: '1500.00', capacity: 1 },
      { room_id: 2, room_number: '102', room_type_id: 2, status: 'Available', floor_number: 1, room_type_name: 'Double', base_price: '2500.00', capacity: 2 },
      { room_id: 3, room_number: '201', room_type_id: 3, status: 'Available', floor_number: 2, room_type_name: 'VIP Suite', base_price: '5000.00', capacity: 4 },
    ];

    this.menu = [
      { menu_id: 1, name: 'ልዩ የክትፎ ፍላጎት (Special Kitfo)', category: 'ባህላዊ', base_price: '450.00', description: 'በንጹህ ቅቤ፣ ሚጥሚጣ እና አይብ የተዘጋጀ', tag: 'AI Pick' },
      { menu_id: 2, name: 'ዶሮ ወጥ ከእንቁላል ጋር (Doro Wat)', category: 'ባህላዊ', base_price: '500.00', description: 'ባህላዊ የሀበሻ ዶሮ ወጥ ከቤት ውስጥ ቅቤ ጋር', tag: 'ተወዳጅ' },
      { menu_id: 3, name: 'ስፔሻል ቲብስ (Special Tibs)', category: 'ጥብስ', base_price: '480.00', description: 'በጥሩ ስጋ፣ ፔፐር እና ሮዝመሪ የተጠበሰ', tag: 'ትኩስ' },
    ];
  }

  public async query(text: string, params: any[] = []): Promise<{ rows: any[]; rowCount: number }> {
    const q = text.toLowerCase().trim();

    if (q.includes('select now()')) return { rows: [{ now: new Date().toISOString() }], rowCount: 1 };
    if (q.includes('from users')) {
      if (params.length > 0 && typeof params[0] === 'string') {
        const email = params[0].toLowerCase();
        const found = this.users.filter(u => u.email.toLowerCase() === email && u.is_active);
        return { rows: found, rowCount: found.length };
      }
      return { rows: this.users, rowCount: this.users.length };
    }
    if (q.includes('insert into users')) {
      const newUser = { user_id: this.users.length + 1, full_name: params[0] || 'New User', email: params[1] || '', password_hash: params[2] || '', role: params[3] || 'Receptionist', phone_number: params[4] || '', is_active: true };
      this.users.push(newUser);
      return { rows: [newUser], rowCount: 1 };
    }
    if (q.includes('from room_types')) return { rows: this.roomTypes, rowCount: this.roomTypes.length };
    if (q.includes('from rooms')) return { rows: this.rooms, rowCount: this.rooms.length };
    if (q.includes('from restaurant_menu')) return { rows: this.menu, rowCount: this.menu.length };
    if (q.includes('from guests')) {
      if (params.length > 0 && typeof params[0] === 'string' && q.includes('email')) {
        const email = params[0].toLowerCase();
        const found = this.guests.filter(g => (g.email || '').toLowerCase() === email);
        return { rows: found, rowCount: found.length };
      }
      return { rows: this.guests, rowCount: this.guests.length };
    }
    if (q.includes('insert into guests')) {
      const newGuest = {
        guest_id: this.guests.length + 1,
        full_name: params[0] || 'Hotel Guest',
        email: params[1] || '',
        phone_number: params[2] || '',
        password_hash: params[3] || null,
        created_at: new Date().toISOString(),
      };
      this.guests.push(newGuest);
      return { rows: [newGuest], rowCount: 1 };
    }
    if (q.includes('update guests')) {
      if (q.includes('failed_login_attempts') && q.includes('locked_until')) {
        const gid = Number(params[params.length - 1]);
        const idx = this.guests.findIndex(g => g.guest_id === gid);
        if (idx !== -1) {
          this.guests[idx] = {
            ...this.guests[idx],
            failed_login_attempts: Number(params[0] ?? 0),
            locked_until: params[1] ?? null,
          };
          return { rows: [this.guests[idx]], rowCount: 1 };
        }
        return { rows: [], rowCount: 0 };
      }
      const gid = Number(params[3]);
      const idx = this.guests.findIndex(g => g.guest_id === gid);
      if (idx !== -1) {
        this.guests[idx] = {
          ...this.guests[idx],
          full_name: params[0] || this.guests[idx].full_name,
          phone_number: params[1] || this.guests[idx].phone_number,
          password_hash: params[2] || this.guests[idx].password_hash,
        };
        return { rows: [this.guests[idx]], rowCount: 1 };
      }
      return { rows: [], rowCount: 0 };
    }
    if (q.includes('from reservations')) return { rows: this.reservations, rowCount: this.reservations.length };
    if (q.includes('from complaints')) return { rows: this.complaints, rowCount: this.complaints.length };

    // Notifications in-memory fallback
    if (q.includes('from notifications')) return { rows: this.notifications, rowCount: this.notifications.length };
    if (q.includes('insert into notifications')) {
      const n = { notification_id: this.notifications.length + 1, id: params[0] || `notif-${Date.now()}`, type: params[1] || 'info', category: params[2] || 'general', title: params[3] || '', message: params[4] || '', target_roles: params[5] || [], is_read: false, created_at: new Date().toISOString() };
      const idx = this.notifications.findIndex(x => x.id === n.id);
      if (idx !== -1) this.notifications[idx] = { ...this.notifications[idx], ...n };
      else this.notifications.unshift(n);
      return { rows: [n], rowCount: 1 };
    }
    if (q.includes('update notifications')) {
      if (params.length > 0) { const id = String(params[0]); this.notifications = this.notifications.map(n => n.id === id || String(n.notification_id) === id ? { ...n, is_read: true } : n); }
      else { this.notifications = this.notifications.map(n => ({ ...n, is_read: true })); }
      return { rows: this.notifications, rowCount: this.notifications.length };
    }
    if (q.includes('delete from notifications')) { this.notifications = []; return { rows: [], rowCount: 0 }; }

    // Payment receipts in-memory fallback
    if (q.includes('insert into payment_receipts')) {
      const rec = {
        receipt_id: this.paymentReceipts.length + 1,
        reference: params[0],
        receipt_type: params[1] || 'Dining & Beverage Receipt',
        guest_name: params[2] || 'Golden Guest',
        guest_email: params[3] || null,
        guest_phone: params[4] || null,
        location: params[5] || '',
        payment_method: params[6] || 'Chapa',
        payment_reference: params[7] || null,
        telebirr_reference: params[8] || null,
        status_label: params[9] || 'Paid',
        subtotal: Number(params[10] || 0),
        vat: Number(params[11] || 0),
        service_charge: Number(params[12] || 0),
        total: Number(params[13] || 0),
        currency: params[14] || 'ETB',
        items_json: typeof params[15] === 'string' ? JSON.parse(params[15]) : (params[15] || []),
        verified_by: null,
        verified_at: null,
        issued_at: new Date().toISOString(),
      };
      const idx = this.paymentReceipts.findIndex(r => r.reference === rec.reference);
      if (idx !== -1) this.paymentReceipts[idx] = { ...this.paymentReceipts[idx], ...rec };
      else this.paymentReceipts.unshift(rec);
      return { rows: [rec], rowCount: 1 };
    }
    if (q.includes('update payment_receipts')) {
      const verifiedBy = params[0] || 'Staff';
      const code = String(params[1] || '').trim().toUpperCase();
      let updated: any = null;
      this.paymentReceipts = this.paymentReceipts.map(r => {
        if (
          String(r.reference || '').toUpperCase() === code ||
          String(r.payment_reference || '').toUpperCase() === code ||
          String(r.telebirr_reference || '').toUpperCase() === code
        ) {
          updated = { ...r, verified_by: verifiedBy, verified_at: new Date().toISOString() };
          return updated;
        }
        return r;
      });
      return { rows: updated ? [updated] : [], rowCount: updated ? 1 : 0 };
    }
    if (q.includes('from payment_receipts')) {
      if (params.length > 0 && typeof params[0] === 'string') {
        const code = params[0].trim().toUpperCase();
        const found = this.paymentReceipts.filter(
          r =>
            String(r.reference || '').toUpperCase() === code ||
            String(r.payment_reference || '').toUpperCase() === code ||
            String(r.telebirr_reference || '').toUpperCase() === code
        );
        return { rows: found, rowCount: found.length };
      }
      return { rows: this.paymentReceipts, rowCount: this.paymentReceipts.length };
    }

    return { rows: [], rowCount: 0 };
  }
}

const memoryStore = new MemoryStore();

// Resilient Pool Wrapper: tries real Supabase first, falls back to in-memory store
export const db = {
  async query(text: string, params?: any[]) {
    try {
      return await pool.query(text, params);
    } catch (err: any) {
      console.warn(`[DB Fallback] Supabase failed (${err.code || err.message}). Using in-memory store.`);
      return await memoryStore.query(text, params);
    }
  },
  async connect() {
    try {
      return await pool.connect();
    } catch (err: any) {
      console.warn(`[DB Fallback] Supabase client connect failed. Using mock client.`);
      return {
        query: async (text: string, params?: any[]) => memoryStore.query(text, params),
        release: () => {},
      } as unknown as PoolClient;
    }
  }
};

// Initialize connection test and auto-create tables
pool.query('SELECT NOW()')
  .then(async (res) => {
    console.log('✅ Supabase PostgreSQL connected! Timestamp:', res.rows[0].now);
    await seedDefaultUsers(pool);
  })
  .catch((err) => {
    console.error('⚠️ Supabase connection failed:', err.message);
    console.log('ℹ️ Running in resilient mode with in-memory fallback.');
  });

// Export pool directly so notification controller can bypass fallback wrapper
export { pool };
export default db;
