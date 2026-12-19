import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import dotenv from 'dotenv';
import { pool as pgPool } from './config/db';

import userRoutes from './routes/userRoutes';
import roomRoutes from './routes/roomRoutes';
import reservationRoutes from './routes/reservationRoutes';
import paymentRoutes from './routes/paymentRoutes';
import hrRoutes from './routes/hrRoutes';
import operationsRoutes from './routes/operationsRoutes';
import attendanceRoutes from './routes/attendanceRoutes';
import posRoutes from './routes/posRoutes';
import reportRoutes from './routes/reportRoutes';
import authRoutes from './routes/authRoutes';
import pricingRoutes from './routes/pricingRoutes';
import serviceRoutes from './routes/serviceRoutes';
import complaintRoutes from './routes/complaintRoutes';
import notificationRoutes from './routes/notificationRoutes';


dotenv.config();

const app = new Hono();
app.use('/*', cors());

app.get('/', (c) =>
  c.json({ status: 'success', message: 'Welcome to Golden Hotel ERP API (Hono.js & TypeScript)' })
);

app.get('/api/health', async (c) => {
  let dbHost = 'not-set';
  try {
    if (process.env.DATABASE_URL) {
      dbHost = new URL(process.env.DATABASE_URL).hostname;
    }
  } catch {
    dbHost = 'invalid-url';
  }
  try {
    const result = await pgPool.query('SELECT NOW()');
    const roomsRes = await pgPool.query('SELECT COUNT(*) FROM rooms').catch((e: any) => ({ rows: [{ count: null }], error: e.message }));
    return c.json({
      status: 'success',
      database: 'Connected',
      dbHost,
      timestamp: result.rows[0].now,
      roomsCount: roomsRes.rows?.[0]?.count ?? null,
    });
  } catch (error: any) {
    return c.json({ status: 'error', database: 'Disconnected', dbHost, message: error.message }, 500);
  }
});

app.route('/api/users', userRoutes);
app.route('/api/rooms', roomRoutes);
app.route('/api/reservations', reservationRoutes);
app.route('/api/payments', paymentRoutes);
app.route('/api/hr', hrRoutes);
app.route('/api/operations', operationsRoutes);
app.route('/api/attendance', attendanceRoutes);
app.route('/api/pos', posRoutes);
app.route('/api/reports', reportRoutes);
app.route('/api/auth', authRoutes);
app.route('/api/pricing', pricingRoutes);
app.route('/api/services', serviceRoutes);
app.route('/api/complaints', complaintRoutes);
app.route('/api/notifications', notificationRoutes);


const port = Number(process.env.PORT) || 3000;

serve({ fetch: app.fetch, port }, () => {
  console.log(`Golden Hotel ERP server running on port ${port}`);
});
