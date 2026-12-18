-- =========================================================
--  GOLDEN HOTEL ERP (ወርቃማው ሆቴል) — FULL DATABASE SCHEMA
--  PostgreSQL 15
--  Consolidated & de-duplicated from all project discussions
-- =========================================================

-- ---------------------------------------------------------
-- 1. USERS / STAFF
-- ---------------------------------------------------------
CREATE TABLE users (
    user_id        SERIAL PRIMARY KEY,
    full_name      VARCHAR(100) NOT NULL,
    email          VARCHAR(100) UNIQUE NOT NULL,
    password_hash  VARCHAR(255) NOT NULL,
    role           VARCHAR(50) NOT NULL,
    phone_number   VARCHAR(20),
    is_active      BOOLEAN DEFAULT TRUE,
    created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------
-- 2. ROOM TYPES & ROOMS
-- ---------------------------------------------------------
CREATE TABLE room_types (
    room_type_id SERIAL PRIMARY KEY,
    name         VARCHAR(50) UNIQUE NOT NULL,       -- Single, Double, Suite, Deluxe
    description  TEXT,
    base_price   DECIMAL(10,2) NOT NULL,
    capacity     INT NOT NULL,
    created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE rooms (
    room_id       SERIAL PRIMARY KEY,
    room_number   VARCHAR(20) UNIQUE NOT NULL,
    room_type_id  INT REFERENCES room_types(room_type_id) ON DELETE CASCADE,
    status        VARCHAR(30) CHECK (status IN ('Available','Occupied','Maintenance','Cleaning')) DEFAULT 'Available',
    floor_number  INT,
    created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------
-- 3. GUESTS & RESERVATIONS
-- ---------------------------------------------------------
CREATE TABLE guests (
    guest_id               SERIAL PRIMARY KEY,
    full_name              VARCHAR(100) NOT NULL,
    email                  VARCHAR(100),
    phone_number            VARCHAR(20) NOT NULL,
    password_hash          VARCHAR(255),
    failed_login_attempts  INT DEFAULT 0,
    locked_until           TIMESTAMP,
    identification_type    VARCHAR(50),
    identification_number  VARCHAR(100) UNIQUE,
    id_front_image         TEXT,
    id_back_image          TEXT,
    created_at             TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE reservations (
    reservation_id  SERIAL PRIMARY KEY,
    guest_id        INT REFERENCES guests(guest_id) ON DELETE CASCADE,
    room_id         INT REFERENCES rooms(room_id) ON DELETE SET NULL,
    check_in_date   TIMESTAMP NOT NULL,
    check_out_date  TIMESTAMP NOT NULL,
    status          VARCHAR(30) CHECK (status IN ('Pending','Confirmed','Checked-In','Checked-Out','Cancelled')) DEFAULT 'Pending',
    total_amount    DECIMAL(10,2) NOT NULL,
    id_front_image  TEXT,
    id_back_image   TEXT,
    created_by      INT REFERENCES users(user_id),
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------
-- 4. PAYMENTS & INVOICES
-- ---------------------------------------------------------
CREATE TABLE payments (
    payment_id             SERIAL PRIMARY KEY,
    reservation_id         INT REFERENCES reservations(reservation_id) ON DELETE CASCADE,
    amount                 DECIMAL(10,2) NOT NULL,
    payment_method         VARCHAR(50) CHECK (payment_method IN ('CBE','Chapa','Telebirr','Cash','Credit Card')) NOT NULL,
    payment_status         VARCHAR(30) CHECK (payment_status IN ('Pending','Completed','Failed','Refunded')) DEFAULT 'Pending',
    transaction_reference  VARCHAR(100) UNIQUE,
    paid_at                TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE invoices (
    invoice_id       SERIAL PRIMARY KEY,
    reservation_id   INT REFERENCES reservations(reservation_id) ON DELETE CASCADE,
    total_amount     DECIMAL(10,2) NOT NULL,
    tax_amount       DECIMAL(10,2) DEFAULT 0.00,
    discount_amount  DECIMAL(10,2) DEFAULT 0.00,
    invoice_status   VARCHAR(30) CHECK (invoice_status IN ('Unpaid','Paid','Cancelled')) DEFAULT 'Unpaid',
    issued_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------
-- 5. HOUSEKEEPING & INVENTORY
-- ---------------------------------------------------------
CREATE TABLE housekeeping (
    task_id      SERIAL PRIMARY KEY,
    room_id      INT REFERENCES rooms(room_id) ON DELETE CASCADE,
    assigned_to  INT REFERENCES users(user_id) ON DELETE SET NULL,
    task_status  VARCHAR(30) CHECK (task_status IN ('Pending','In Progress','Completed')) DEFAULT 'Pending',
    notes        TEXT,
    created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE inventory (
    item_id        SERIAL PRIMARY KEY,
    item_name      VARCHAR(100) NOT NULL,
    category       VARCHAR(50),   -- Housekeeping, Kitchen, Maintenance
    quantity       INT NOT NULL,
    unit_price     DECIMAL(10,2),
    reorder_level  INT DEFAULT 5,
    updated_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------
-- 6. AUDIT LOG
-- ---------------------------------------------------------
CREATE TABLE audit_logs (
    log_id           SERIAL PRIMARY KEY,
    user_id          INT REFERENCES users(user_id) ON DELETE SET NULL,
    action           VARCHAR(255) NOT NULL,
    table_affected   VARCHAR(50),
    record_id        INT,
    action_timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------
-- 7. HR / RECRUITMENT
-- ---------------------------------------------------------
CREATE TABLE job_postings (
    job_id       SERIAL PRIMARY KEY,
    title        VARCHAR(100) NOT NULL,
    description  TEXT NOT NULL,
    department   VARCHAR(50) NOT NULL,   -- Front Desk, Housekeeping, Kitchen
    status       VARCHAR(20) CHECK (status IN ('Open','Closed')) DEFAULT 'Open',
    posted_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE job_applications (
    application_id  SERIAL PRIMARY KEY,
    job_id          INT REFERENCES job_postings(job_id) ON DELETE CASCADE,
    applicant_name  VARCHAR(100) NOT NULL,
    email           VARCHAR(100) NOT NULL,
    phone_number    VARCHAR(20) NOT NULL,
    resume_url      TEXT NOT NULL,
    status          VARCHAR(30) CHECK (status IN ('Submitted','Shortlisted','Interviewed','Hired','Rejected')) DEFAULT 'Submitted',
    applied_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------
-- 8. ATTENDANCE & CASH SHORTAGES
-- ---------------------------------------------------------
CREATE TABLE attendance (
    attendance_id  SERIAL PRIMARY KEY,
    user_id        INT REFERENCES users(user_id) ON DELETE CASCADE,
    date           DATE NOT NULL,
    status         VARCHAR(30) CHECK (status IN ('Present','Absent','Late','On Leave')) DEFAULT 'Present',
    check_in_time  TIMESTAMP,
    check_out_time TIMESTAMP,
    created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE cash_shortages (
    shortage_id       SERIAL PRIMARY KEY,
    user_id           INT REFERENCES users(user_id) ON DELETE CASCADE,
    reported_date     DATE DEFAULT CURRENT_DATE,
    expected_amount   DECIMAL(10,2) NOT NULL,
    actual_amount     DECIMAL(10,2) NOT NULL,
    shortage_amount   DECIMAL(10,2) GENERATED ALWAYS AS (expected_amount - actual_amount) STORED,
    reason            TEXT,
    status            VARCHAR(30) CHECK (status IN ('Pending Review','Resolved','Under Investigation')) DEFAULT 'Pending Review',
    created_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------
-- 9. RESTAURANT / POS
-- ---------------------------------------------------------
CREATE TABLE restaurant_menu (
    menu_id      SERIAL PRIMARY KEY,
    name         VARCHAR(150) NOT NULL,
    name_en      VARCHAR(200),
    name_am      VARCHAR(200),
    category     VARCHAR(100) NOT NULL,   -- ባህላዊ, ጥብስ, ዘመናዊ, መጠጥ
    base_price   DECIMAL(10,2) NOT NULL,
    description  TEXT,
    tag          VARCHAR(100),            -- e.g. AI Pick, ተወዳጅ
    image        TEXT,
    created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE pos_orders (
    order_id        SERIAL PRIMARY KEY,
    reservation_id  INT REFERENCES reservations(reservation_id) ON DELETE CASCADE,
    item_name       VARCHAR(100) NOT NULL,
    quantity        INT NOT NULL,
    unit_price      DECIMAL(10,2) NOT NULL,
    total_price     DECIMAL(10,2) GENERATED ALWAYS AS (quantity * unit_price) STORED,
    order_status    VARCHAR(30) CHECK (order_status IN ('Pending','Delivered','Charged to Room')) DEFAULT 'Pending',
    ordered_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------
-- 10. NOTIFICATIONS
-- ---------------------------------------------------------
CREATE TABLE notifications (
    notification_id  SERIAL PRIMARY KEY,
    user_id          INT REFERENCES users(user_id) ON DELETE CASCADE,
    title            VARCHAR(150) NOT NULL,
    message          TEXT NOT NULL,
    is_read          BOOLEAN DEFAULT FALSE,
    created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------
-- 11. AI DYNAMIC PRICING
-- ---------------------------------------------------------
CREATE TABLE ai_dynamic_pricing_rules (
    id               SERIAL PRIMARY KEY,
    rule_name        VARCHAR(150) NOT NULL,   -- e.g. Meskel Holiday Surge, Weekend Rate
    target_date      DATE DEFAULT NULL,       -- specific holiday date (NULL = general rule)
    traffic_level    VARCHAR(20),             -- Low, Medium, High
    price_multiplier DECIMAL(4,2) NOT NULL,   -- e.g. 1.35 for +35%
    is_active        BOOLEAN DEFAULT TRUE,
    created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------
-- 12. IN-ROOM SMART SERVICE REQUESTS (Housekeeping/Laundry/Maintenance via app)
-- ---------------------------------------------------------
CREATE TABLE service_requests (
    id            SERIAL PRIMARY KEY,
    room_number   VARCHAR(50) NOT NULL,
    service_type  VARCHAR(100) NOT NULL,   -- Housekeeping, Laundry, Maintenance, Room Service
    description   TEXT,
    status        VARCHAR(50) DEFAULT 'Pending',  -- Pending, In Progress, Completed
    created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------
-- 13. GUEST COMPLAINTS & GRIEVANCE RESOLUTION
-- ---------------------------------------------------------
CREATE TABLE complaints (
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
