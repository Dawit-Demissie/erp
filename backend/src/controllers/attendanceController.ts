import { Context } from 'hono';
import pool from '../config/db';

export const getAttendance = async (c: Context) => {
  try {
    const query = `
      SELECT a.attendance_id, a.date, a.status, a.check_in_time, a.check_out_time,
             COALESCE(a.staff_name, u.full_name, 'Staff Member') AS staff_name, 
             COALESCE(a.role, u.role, 'Front Desk') AS role
      FROM attendance a
      LEFT JOIN users u ON a.user_id = u.user_id
      ORDER BY a.date DESC, a.attendance_id DESC;
    `;
    const result = await pool.query(query);
    return c.json({ status: 'success', data: result.rows }, 200);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const markAttendance = async (c: Context) => {
  try {
    const body = await c.req.json();
    const { user_id, staff_name, role, date, status, check_in_time, check_out_time } = body;
    
    let targetUserId = user_id || null;
    const staffName = staff_name ? staff_name.trim() : 'Staff Member';
    const staffRole = role ? role.trim() : 'Front Desk';
    const recordDate = date || new Date().toISOString().split('T')[0];
    const attStatus = status || 'Present';
    const checkIn = attStatus === 'Absent' || attStatus === 'On Leave' ? null : (check_in_time || '08:00 AM');
    const checkOut = check_out_time || null;

    const query = `
      INSERT INTO attendance (user_id, staff_name, role, date, status, check_in_time, check_out_time)
      VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *;
    `;
    const result = await pool.query(query, [
      targetUserId,
      staffName,
      staffRole,
      recordDate,
      attStatus,
      checkIn,
      checkOut
    ]);

    const inserted = result.rows[0];
    return c.json({ 
      status: 'success', 
      message: 'Attendance recorded successfully', 
      data: {
        ...inserted,
        staff_name: staffName,
        role: staffRole,
      }
    }, 201);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const updateAttendance = async (c: Context) => {
  try {
    const id = c.req.param('id');
    const body = await c.req.json();
    const { status, check_out_time, check_in_time } = body;

    const updates: string[] = [];
    const values: any[] = [];
    let paramIdx = 1;

    if (status !== undefined) {
      updates.push(`status = $${paramIdx++}`);
      values.push(status);
      if (status === 'Absent' || status === 'On Leave') {
        updates.push(`check_in_time = NULL`);
      }
    }
    if (check_out_time !== undefined) {
      updates.push(`check_out_time = $${paramIdx++}`);
      values.push(check_out_time);
    }
    if (check_in_time !== undefined && status !== 'Absent' && status !== 'On Leave') {
      updates.push(`check_in_time = $${paramIdx++}`);
      values.push(check_in_time);
    }

    if (updates.length === 0) {
      return c.json({ status: 'error', message: 'No fields to update' }, 400);
    }

    values.push(id);
    const query = `UPDATE attendance SET ${updates.join(', ')} WHERE attendance_id = $${paramIdx} RETURNING *`;
    const result = await pool.query(query, values);

    if (result.rows.length === 0) {
      return c.json({ status: 'error', message: 'Attendance record not found' }, 404);
    }

    return c.json({ status: 'success', data: result.rows[0] }, 200);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const deleteAttendance = async (c: Context) => {
  try {
    const id = c.req.param('id');
    const result = await pool.query('DELETE FROM attendance WHERE attendance_id = $1 RETURNING *', [id]);
    if (result.rows.length === 0) {
      return c.json({ status: 'error', message: 'Record not found' }, 404);
    }
    return c.json({ status: 'success', message: 'Attendance record deleted' }, 200);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const getShortages = async (c: Context) => {
  try {
    const query = `
      SELECT cs.shortage_id, cs.reported_date, cs.expected_amount, cs.actual_amount,
             cs.shortage_amount, cs.reason, cs.status,
             COALESCE(cs.staff_name, u.full_name, 'Staff Cashier') AS staff_name,
             COALESCE(cs.role, u.role, 'Cashier / Front Desk') AS role
      FROM cash_shortages cs
      LEFT JOIN users u ON cs.user_id = u.user_id
      ORDER BY cs.reported_date DESC, cs.shortage_id DESC;
    `;
    const result = await pool.query(query);
    return c.json({ status: 'success', data: result.rows }, 200);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const reportShortage = async (c: Context) => {
  try {
    const body = await c.req.json();
    const { user_id, staff_name, role, date, reported_date, expected_amount, actual_amount, reason, status } = body;
    
    const staffName = (staff_name || 'Staff Cashier').trim();
    const staffRole = (role || 'Cashier / Front Desk').trim();
    const repDate = reported_date || date || new Date().toISOString().split('T')[0];
    const exp = parseFloat(expected_amount);
    const act = parseFloat(actual_amount);
    const shortStatus = status || 'Pending';

    const query = `
      INSERT INTO cash_shortages (user_id, staff_name, role, reported_date, expected_amount, actual_amount, reason, status)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *;
    `;
    const result = await pool.query(query, [
      user_id || null,
      staffName,
      staffRole,
      repDate,
      exp,
      act,
      reason || 'Daily shift register discrepancy',
      shortStatus,
    ]);

    const inserted = result.rows[0];
    return c.json({
      status: 'success',
      message: 'Cash shortage reported to manager successfully',
      data: {
        ...inserted,
        staff_name: staffName,
        role: staffRole,
      },
    }, 201);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const updateShortageStatus = async (c: Context) => {
  try {
    const id = c.req.param('id');
    const { status } = await c.req.json();
    const result = await pool.query(
      'UPDATE cash_shortages SET status = $1 WHERE shortage_id = $2 RETURNING *',
      [status || 'Resolved', id]
    );
    if (result.rows.length === 0) {
      return c.json({ status: 'error', message: 'Shortage record not found' }, 404);
    }
    return c.json({ status: 'success', data: result.rows[0] }, 200);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const deleteShortage = async (c: Context) => {
  try {
    const id = c.req.param('id');
    const result = await pool.query('DELETE FROM cash_shortages WHERE shortage_id = $1 RETURNING *', [id]);
    if (result.rows.length === 0) {
      return c.json({ status: 'error', message: 'Shortage record not found' }, 404);
    }
    return c.json({ status: 'success', message: 'Shortage record deleted' }, 200);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};
