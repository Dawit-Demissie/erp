# Golden Hotel ERP (ወርቃማው ሆቴል)

Cloud-native Hotel Management ERP — final year project (Wachemo University).
Stack: **Next.js + TypeScript** (frontend), **Hono.js + TypeScript** (backend), **PostgreSQL** (database).

This is every piece of code discussed during planning, cleaned up, de-duplicated,
and arranged into a proper, runnable project structure.

## Folder layout

```
golden-hotel-erp/
├── database/
│   ├── schema.sql      # every table (12 modules), run this first
│   └── seed.sql        # sample menu items, room types, pricing rules
│
├── backend/             (Hono.js API, port 3000)
│   ├── package.json
│   ├── .env.example
│   └── src/
│       ├── index.ts             # server entry — mounts every route
│       ├── config/db.ts         # PostgreSQL connection pool
│       ├── controllers/         # one file per module (11 controllers)
│       └── routes/              # one file per module (12 routers)
│
└── frontend/             (Next.js App Router)
    ├── package.json
    ├── tailwind.config.js
    ├── tsconfig.json
    └── src/
        ├── app/
        │   ├── layout.tsx           # wraps app in LanguageProvider
        │   ├── login/page.tsx       # email/password + Google SSO + AM/EN toggle
        │   ├── careers/page.tsx     # job postings & applications
        │   ├── mobile/page.tsx      # customer-facing mobile app (menu, IoT service requests, map, voice search)
        │   └── dashboard/
        │       ├── layout.tsx       # sidebar + logout
        │       ├── page.tsx         # overview cards (live from /api/reports)
        │       ├── rooms/page.tsx
        │       ├── reservations/page.tsx
        │       ├── pos/page.tsx     # restaurant ordering with qty steppers + running total
        │       ├── attendance/page.tsx
        │       └── reports/page.tsx # PDF/Excel export
        ├── components/HotelChatbot.tsx   # floating AI assistant, calls /api/services/chatbot
        ├── context/LanguageContext.tsx   # Amharic/English toggle
        └── services/api.ts               # Axios client (baseURL http://localhost:3000/api)
```

## Backend modules (controllers ↔ routes ↔ tables)

| Module        | Controller                 | Route prefix         | Tables |
|---------------|-----------------------------|-----------------------|--------|
| Auth          | authController.ts           | /api/auth             | users |
| Users         | userController.ts           | /api/users             | users |
| Rooms         | roomController.ts           | /api/rooms             | rooms, room_types |
| Reservations  | reservationController.ts    | /api/reservations      | guests, reservations |
| Payments      | paymentController.ts        | /api/payments          | payments, invoices |
| HR            | hrController.ts             | /api/hr                | job_postings, job_applications |
| Operations    | operationsController.ts     | /api/operations        | housekeeping, inventory |
| Attendance    | attendanceController.ts     | /api/attendance        | attendance, cash_shortages |
| POS           | posController.ts            | /api/pos               | restaurant_menu, pos_orders |
| Reports       | reportController.ts         | /api/reports            | derived from payments/rooms/reservations |
| Pricing (AI)  | pricingController.ts        | /api/pricing            | ai_dynamic_pricing_rules |
| Services      | serviceController.ts        | /api/services            | service_requests + chatbot |

## Running it

```bash
# 1. Database
psql -U postgres -c "CREATE DATABASE golden_hotel_erp;"
psql -U postgres -d golden_hotel_erp -f database/schema.sql
psql -U postgres -d golden_hotel_erp -f database/seed.sql

# 2. Backend
cd backend
cp .env.example .env   # set your DATABASE_URL
bun install            # or: npm install
bun run dev            # or: npx tsx watch src/index.ts

# 3. Frontend
cd ../frontend
npm install
npm run dev
```

Backend runs on `http://localhost:3000`, frontend on `http://localhost:3001` (or 3000 if backend
port is changed) — visit `/login` to sign in, `/dashboard` for staff, `/mobile` for the
customer-facing app, `/careers` for recruitment.

## Notes

- All money-affecting operations (reservation creation, payment processing, POS charge-to-room)
  use PostgreSQL transactions (`BEGIN`/`COMMIT`/`ROLLBACK`) so the database can never end up
  half-updated.
- AI dynamic pricing is entirely database-driven: `ai_dynamic_pricing_rules` holds holiday-specific
  and general multipliers; `pricingController.calculatePriceFromRules()` looks them up and applies
  them — no hardcoded holiday list in application code.
- Reports (PDF/Excel) need no dedicated table — they're computed on demand from
  `payments`, `reservations`, and `rooms`.
