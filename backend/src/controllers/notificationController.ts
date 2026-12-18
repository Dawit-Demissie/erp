import { Context } from 'hono';
import { pool } from '../config/db';

// Use the real Supabase pool directly — ensures notifications persist to PostgreSQL, not in-memory fallback
const realDb = pool;

// ── Get all notifications (filtered optionally by role / category) ───────────
export const getNotifications = async (c: Context) => {
  try {
    const role = c.req.query('role');
    const category = c.req.query('category');
    const limit = Number(c.req.query('limit')) || 50;

    let queryText = `
      SELECT notification_id, id, type, category, title, message, target_roles, is_read, created_at
      FROM notifications
    `;
    const whereClauses: string[] = [];
    const params: any[] = [];

    if (category) {
      params.push(category);
      whereClauses.push(`category = $${params.length}`);
    }

    if (whereClauses.length > 0) {
      queryText += ` WHERE ` + whereClauses.join(' AND ');
    }

    queryText += ` ORDER BY created_at DESC LIMIT $${params.length + 1}`;
    params.push(limit);

    const result = await realDb.query(queryText, params);
    
    // Format rows to match frontend NotificationItem interface
    const formatted = (result.rows || []).map((row: any) => ({
      id: row.id || `notif-${row.notification_id}`,
      type: row.type || 'info',
      category: row.category || 'general',
      title: row.title,
      message: row.message,
      targetRoles: row.target_roles || [],
      read: Boolean(row.is_read),
      createdAt: row.created_at ? new Date(row.created_at).getTime() : Date.now(),
    }));

    // If role is specified and not executive admin/manager, filter visible
    let visible = formatted;
    if (role && !['Admin', 'Super Admin', 'Hotel Manager', 'Manager'].includes(role)) {
      visible = formatted.filter((item: any) => {
        if (!item.targetRoles || item.targetRoles.length === 0 || item.targetRoles.includes('all')) return true;
        return item.targetRoles.includes(role);
      });
    }

    return c.json({ status: 'success', data: visible }, 200);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

// ── Create a new notification (broadcast from front desk, housekeeping, etc.) ─
export const createNotification = async (c: Context) => {
  try {
    const body = await c.req.json();
    const { id, type, category, title, message, targetRoles, target_roles } = body;

    if (!title || !message) {
      return c.json({ status: 'error', message: 'Title and message are required.' }, 400);
    }

    const notifId = id || `notif-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const notifType = type || 'info';
    const notifCategory = category || 'general';
    const roles = targetRoles || target_roles || [];

    const query = `
      INSERT INTO notifications (id, type, category, title, message, target_roles, is_read, created_at)
      VALUES ($1, $2, $3, $4, $5, $6, FALSE, CURRENT_TIMESTAMP)
      ON CONFLICT (id) DO UPDATE 
        SET title = EXCLUDED.title,
            message = EXCLUDED.message,
            type = EXCLUDED.type,
            category = EXCLUDED.category
      RETURNING notification_id, id, type, category, title, message, target_roles, is_read, created_at;
    `;

    const result = await realDb.query(query, [
      notifId,
      notifType,
      notifCategory,
      title,
      message,
      roles,
    ]);

    const row = result.rows[0] || {
      id: notifId,
      type: notifType,
      category: notifCategory,
      title,
      message,
      target_roles: roles,
      is_read: false,
      created_at: new Date().toISOString(),
    };

    return c.json({
      status: 'success',
      message: 'Notification created in database',
      data: {
        id: row.id,
        type: row.type,
        category: row.category,
        title: row.title,
        message: row.message,
        targetRoles: row.target_roles || [],
        read: Boolean(row.is_read),
        createdAt: row.created_at ? new Date(row.created_at).getTime() : Date.now(),
      },
    }, 201);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

// ── Mark a notification as read ──────────────────────────────────────────────
export const markNotificationRead = async (c: Context) => {
  try {
    const id = c.req.param('id');
    const query = `
      UPDATE notifications
      SET is_read = TRUE
      WHERE id = $1 OR notification_id::text = $1
      RETURNING *;
    `;
    const result = await realDb.query(query, [id]);
    return c.json({ status: 'success', message: 'Notification marked as read', data: result.rows[0] }, 200);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

// ── Mark all notifications as read ────────────────────────────────────────────
export const markAllNotificationsRead = async (c: Context) => {
  try {
    const role = c.req.query('role');
    let query = `UPDATE notifications SET is_read = TRUE`;
    const params: any[] = [];

    if (role && !['Admin', 'Super Admin', 'Hotel Manager', 'Manager'].includes(role)) {
      query += ` WHERE $1 = ANY(target_roles) OR target_roles = '{}' OR 'all' = ANY(target_roles)`;
      params.push(role);
    }

    await realDb.query(query, params);
    return c.json({ status: 'success', message: 'All notifications marked as read' }, 200);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

// ── Clear all notifications ──────────────────────────────────────────────────
export const clearAllNotifications = async (c: Context) => {
  try {
    await realDb.query(`DELETE FROM notifications`);
    return c.json({ status: 'success', message: 'All notifications cleared' }, 200);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

