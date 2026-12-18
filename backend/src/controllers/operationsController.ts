import { Context } from 'hono';
import pool from '../config/db';

export const getHousekeepingTasks = async (c: Context) => {
  try {
    const query = `
      SELECT h.task_id, h.task_status, h.notes, h.updated_at,
             r.room_number, u.full_name AS assigned_staff
      FROM housekeeping h
      JOIN rooms r ON h.room_id = r.room_id
      LEFT JOIN users u ON h.assigned_to = u.user_id;
    `;
    const result = await pool.query(query);
    return c.json({ status: 'success', data: result.rows }, 200);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const createHousekeepingTask = async (c: Context) => {
  try {
    const { room_id, assigned_to, notes } = await c.req.json();
    const query = `
      INSERT INTO housekeeping (room_id, assigned_to, notes, task_status)
      VALUES ($1, $2, $3, 'Pending') RETURNING *;
    `;
    const result = await pool.query(query, [room_id, assigned_to, notes]);
    return c.json({ status: 'success', message: 'Housekeeping task assigned', data: result.rows[0] }, 201);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const getInventory = async (c: Context) => {
  try {
    const result = await pool.query('SELECT * FROM inventory');
    return c.json({ status: 'success', data: result.rows }, 200);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const addInventoryItem = async (c: Context) => {
  try {
    const { item_name, category, quantity, unit_price, reorder_level } = await c.req.json();
    const query = `
      INSERT INTO inventory (item_name, category, quantity, unit_price, reorder_level)
      VALUES ($1, $2, $3, $4, $5) RETURNING *;
    `;
    const result = await pool.query(query, [item_name, category, quantity, unit_price, reorder_level]);
    return c.json({ status: 'success', message: 'Inventory item added', data: result.rows[0] }, 201);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};
