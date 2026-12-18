import { Context } from 'hono';
import pool from '../config/db';

export const getRoomTypes = async (c: Context) => {
  try {
    const result = await pool.query('SELECT * FROM room_types ORDER BY room_type_id ASC');
    return c.json({ status: 'success', data: result.rows }, 200);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const createRoomType = async (c: Context) => {
  try {
    const { name, description, base_price, capacity } = await c.req.json();
    const query = `
      INSERT INTO room_types (name, description, base_price, capacity)
      VALUES ($1, $2, $3, $4) RETURNING *;
    `;
    const result = await pool.query(query, [name, description, base_price, capacity || 2]);
    return c.json({ status: 'success', message: 'Room type created successfully', data: result.rows[0] }, 201);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const getRooms = async (c: Context) => {
  try {
    const query = `
      SELECT r.room_id, r.room_number, r.status, r.floor_number,
             rt.name AS room_type_name, rt.base_price, rt.capacity, rt.description AS room_description
      FROM rooms r
      LEFT JOIN room_types rt ON r.room_type_id = rt.room_type_id
      ORDER BY r.room_number ASC;
    `;
    const result = await pool.query(query);
    return c.json({ status: 'success', data: result.rows }, 200);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const createRoom = async (c: Context) => {
  try {
    const { room_number, room_type_id, floor_number, status } = await c.req.json();
    const query = `
      INSERT INTO rooms (room_number, room_type_id, floor_number, status)
      VALUES ($1, $2, $3, $4) RETURNING *;
    `;
    const result = await pool.query(query, [room_number, room_type_id || 1, floor_number || 1, status || 'Available']);
    return c.json({ status: 'success', message: 'Room created successfully', data: result.rows[0] }, 201);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const updateRoom = async (c: Context) => {
  try {
    const id = c.req.param('id');
    const { room_number, room_type_id, floor_number, status } = await c.req.json();
    const result = await pool.query(
      `UPDATE rooms SET 
         room_number = COALESCE($1, room_number),
         room_type_id = COALESCE($2, room_type_id),
         floor_number = COALESCE($3, floor_number),
         status = COALESCE($4, status),
         updated_at = NOW()
       WHERE room_number = $5 OR CAST(room_id AS TEXT) = $5
       RETURNING *`,
      [room_number, room_type_id, floor_number, status, id]
    );
    return c.json({ status: 'success', message: 'Room updated successfully', data: result.rows[0] }, 200);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const updateRoomStatus = async (c: Context) => {
  try {
    const id = c.req.param('id');
    const { status } = await c.req.json();
    const result = await pool.query(
      `UPDATE rooms SET status = $1, updated_at = NOW() 
       WHERE room_number = $2 OR CAST(room_id AS TEXT) = $2 
       RETURNING *`,
      [status, id]
    );
    return c.json({ status: 'success', message: 'Room status updated', data: result.rows[0] }, 200);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const deleteRoom = async (c: Context) => {
  try {
    const id = c.req.param('id');
    await pool.query('DELETE FROM rooms WHERE room_id = $1', [id]);
    return c.json({ status: 'success', message: 'Room deleted successfully' }, 200);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};
