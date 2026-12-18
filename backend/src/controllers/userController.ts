import { Context } from 'hono';
import pool from '../config/db';
import bcrypt from 'bcrypt';

export const getUsers = async (c: Context) => {
  try {
    const result = await pool.query(
      'SELECT user_id, full_name, email, role, phone_number, is_active, created_at FROM users ORDER BY created_at ASC'
    );
    return c.json({ status: 'success', data: result.rows }, 200);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const createUser = async (c: Context) => {
  try {
    const { full_name, email, password, role, phone_number } = await c.req.json();
    const password_hash = await bcrypt.hash(password, 10);

    const query = `
      INSERT INTO users (full_name, email, password_hash, role, phone_number)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING user_id, full_name, email, role, phone_number, created_at;
    `;
    const result = await pool.query(query, [full_name, email, password_hash, role, phone_number]);

    return c.json({ status: 'success', message: 'User created successfully', data: result.rows[0] }, 201);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

// Update user role, name, phone_number, is_active, and optionally password
export const updateUser = async (c: Context) => {
  try {
    const id = c.req.param('id');
    const body = await c.req.json();
    const { full_name, role, phone_number, is_active, password } = body;

    const fields: string[] = [];
    const values: any[] = [];
    let idx = 1;

    if (full_name !== undefined) { fields.push(`full_name = $${idx++}`); values.push(full_name); }
    if (role !== undefined)      { fields.push(`role = $${idx++}`);      values.push(role); }
    if (phone_number !== undefined) { fields.push(`phone_number = $${idx++}`); values.push(phone_number); }
    if (is_active !== undefined) { fields.push(`is_active = $${idx++}`); values.push(is_active); }
    if (password) {
      const hash = await bcrypt.hash(password, 10);
      fields.push(`password_hash = $${idx++}`);
      values.push(hash);
    }

    if (fields.length === 0) {
      return c.json({ status: 'error', message: 'No fields to update' }, 400);
    }

    values.push(id);
    const query = `
      UPDATE users SET ${fields.join(', ')}
      WHERE user_id = $${idx}
      RETURNING user_id, full_name, email, role, phone_number, is_active;
    `;

    const result = await pool.query(query, values);
    if (result.rowCount === 0) {
      return c.json({ status: 'error', message: 'User not found' }, 404);
    }

    return c.json({ status: 'success', message: 'User updated successfully', data: result.rows[0] }, 200);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

// Delete user by ID
export const deleteUser = async (c: Context) => {
  try {
    const id = c.req.param('id');
    const result = await pool.query(
      'DELETE FROM users WHERE user_id = $1 RETURNING user_id, full_name',
      [id]
    );
    if (result.rowCount === 0) {
      return c.json({ status: 'error', message: 'User not found' }, 404);
    }
    return c.json({ status: 'success', message: `User ${result.rows[0].full_name} deleted`, data: result.rows[0] }, 200);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

