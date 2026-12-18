import { Context } from 'hono';
import pool from '../config/db';

// Adds a restaurant/bar order. Table orders stay unattached to hotel rooms; room service charges room bill.
export const createPosOrder = async (c: Context) => {
  const payload = await c.req.json();
  const { reservation_id, room_number, table_number, order_type } = payload;
  const kds_category = payload.kds_category || 'Food';
  const special_notes = payload.special_notes || null;
  const prep_time_minutes = Number(payload.prep_time_minutes) || 15;
  const ticketNumber = payload.ticket_number || payload.ticket || ('KDS-' + Date.now() + '-' + Math.floor(Math.random() * 1000));
  const waiter_name = payload.waiter_name || payload.waiter || null;
  const waiter_id = payload.waiter_id || null;
  const isBatch = Array.isArray(payload.items);
  const items = (isBatch ? payload.items : [payload]).map((item: any) => ({
    item_name: typeof item.item_name === 'string' ? item.item_name.trim() : '',
    quantity: Number(item.quantity),
    unit_price: Number(item.unit_price),
  }));

  if (
    items.length === 0 ||
    items.some((item: { item_name: string; quantity: number; unit_price: number }) =>
      !item.item_name || item.item_name.length > 100 ||
      !Number.isInteger(item.quantity) || item.quantity < 1 ||
      !Number.isFinite(item.unit_price) || item.unit_price < 0
    )
  ) {
    return c.json({ status: 'error', message: 'Order items are invalid' }, 400);
  }

  // Detect whether this is a restaurant dining table order vs in-room dining
  const rawDest = String(table_number || room_number || '').trim();
  const isTableOrder = order_type === 'dine-in' ||
    rawDest.toLowerCase().startsWith('t-') ||
    rawDest.toLowerCase().startsWith('table') ||
    rawDest.includes('ጠረጴዛ') ||
    rawDest === 'Bar/Restaurant';

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    let targetReservationId: number | null = null;
    let resolvedTableNumber: string | null = null;
    let orderStatus = 'Pending';

    if (isTableOrder) {
      resolvedTableNumber = rawDest || 'Table 1';
      orderStatus = 'Pending';
      // Table orders DO NOT attach to any hotel room reservation!
      targetReservationId = null;
    } else if (room_number || reservation_id) {
      if (reservation_id) {
        targetReservationId = Number(reservation_id);
        orderStatus = 'Charged to Room';
      } else if (room_number) {
        const resLookup = await client.query(
          `SELECT res.reservation_id 
           FROM reservations res
           LEFT JOIN rooms r ON res.room_id = r.room_id
           WHERE r.room_number = $1 OR CAST(res.reservation_id AS TEXT) = $1
           ORDER BY res.reservation_id DESC LIMIT 1`,
          [String(room_number)]
        );
        if (resLookup.rows.length > 0) {
          targetReservationId = resLookup.rows[0].reservation_id;
          orderStatus = 'Charged to Room';
        } else {
          orderStatus = 'Room Service';
        }
      }
    }

    const orderQuery = `
      INSERT INTO pos_orders (reservation_id, item_name, quantity, unit_price, order_status, kds_status, kds_category, ticket_number, special_notes, prep_time_minutes, table_number, waiter_name, waiter_id)
      VALUES ($1, $2, $3, $4, $5, 'Pending', $6, $7, $8, $9, $10, $11, $12) RETURNING *;
    `;
    const orderResults = [];
    let totalPrice = 0;
    for (const item of items) {
      const result = await client.query(orderQuery, [
        targetReservationId,
        item.item_name,
        item.quantity,
        item.unit_price,
        orderStatus,
        kds_category,
        ticketNumber,
        special_notes,
        prep_time_minutes,
        resolvedTableNumber,
        waiter_name,
        waiter_id,
      ]);
      orderResults.push(result.rows[0]);
      totalPrice += item.quantity * item.unit_price;
    }

    if (targetReservationId) {
      await client.query(
        `UPDATE reservations SET total_amount = total_amount + $1 WHERE reservation_id = $2`,
        [totalPrice, targetReservationId]
      );
    }

    await client.query('COMMIT');
    return c.json({
      status: 'success',
      message: isBatch ? 'POS items added successfully' : 'POS order added successfully',
      data: isBatch ? orderResults : orderResults[0],
    }, 201);
  } catch (error: any) {
    await client.query('ROLLBACK');
    return c.json({ status: 'error', message: error.message }, 500);
  } finally {
    client.release();
  }
};

export const getPosOrders = async (c: Context) => {
  try {
    const query = `
      SELECT po.order_id, po.item_name, po.quantity, po.unit_price, po.total_price, po.order_status,
             po.kds_status, po.kds_category, po.ticket_number, po.special_notes, po.prep_time_minutes,
             po.ordered_at, po.table_number, po.waiter_name, po.waiter_id,
             res.reservation_id,
             CASE 
               WHEN po.reservation_id IS NOT NULL AND g.full_name IS NOT NULL THEN g.full_name
               ELSE NULL 
             END AS guest_name, 
             CASE 
               WHEN po.table_number IS NOT NULL AND po.table_number != '' THEN po.table_number
               WHEN r.room_number IS NOT NULL THEN r.room_number
               ELSE 'Bar/Restaurant'
             END AS room_number
      FROM pos_orders po
      LEFT JOIN reservations res ON po.reservation_id = res.reservation_id
      LEFT JOIN guests g ON res.guest_id = g.guest_id
      LEFT JOIN rooms r ON res.room_id = r.room_id
      ORDER BY po.order_id DESC;
    `;
    const result = await pool.query(query);
    return c.json({ status: 'success', data: result.rows }, 200);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const getMenu = async (c: Context) => {
  try {
    const result = await pool.query('SELECT * FROM restaurant_menu ORDER BY category, name');
    return c.json({ status: 'success', data: result.rows }, 200);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const addMenuItem = async (c: Context) => {
  try {
    const { name, name_en, name_am, category, base_price, description, description_en, description_am, tag, image } = await c.req.json();
    const resolvedName = name || name_en || name_am || 'Dish';
    const resolvedNameEn = name_en || resolvedName;
    const resolvedNameAm = name_am || resolvedName;
    const resolvedDesc = description || description_en || description_am || '';
    const resolvedDescEn = description_en || resolvedDesc;
    const resolvedDescAm = description_am || resolvedDesc;

    const query = `
      INSERT INTO restaurant_menu (name, name_en, name_am, category, base_price, description, description_en, description_am, tag, image)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *;
    `;
    const result = await pool.query(query, [
      resolvedName,
      resolvedNameEn,
      resolvedNameAm,
      category || 'ምግብ',
      Number(base_price) || 100,
      resolvedDesc,
      resolvedDescEn,
      resolvedDescAm,
      tag || null,
      image || null,
    ]);
    return c.json({ status: 'success', message: 'Menu item added successfully', data: result.rows[0] }, 201);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const updateMenuItem = async (c: Context) => {
  try {
    const id = c.req.param('id');
    const { name, name_en, name_am, category, base_price, description, description_en, description_am, tag, image } = await c.req.json();
    const query = `
      UPDATE restaurant_menu
      SET name = COALESCE($1, name),
          name_en = COALESCE($2, name_en),
          name_am = COALESCE($3, name_am),
          category = COALESCE($4, category),
          base_price = COALESCE($5, base_price),
          description = COALESCE($6, description),
          description_en = COALESCE($7, description_en),
          description_am = COALESCE($8, description_am),
          tag = COALESCE($9, tag),
          image = COALESCE($10, image)
      WHERE menu_id = $11
      RETURNING *;
    `;
    const result = await pool.query(query, [
      name || null,
      name_en || null,
      name_am || null,
      category || null,
      base_price ? Number(base_price) : null,
      description || null,
      description_en || null,
      description_am || null,
      tag || null,
      image || null,
      id,
    ]);
    if (result.rows.length === 0) {
      return c.json({ status: 'error', message: 'Menu item not found' }, 404);
    }
    return c.json({ status: 'success', message: 'Menu item updated successfully', data: result.rows[0] }, 200);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const deleteMenuItem = async (c: Context) => {
  try {
    const id = c.req.param('id');
    await pool.query('DELETE FROM restaurant_menu WHERE menu_id = $1', [id]);
    return c.json({ status: 'success', message: 'Menu item deleted successfully' }, 200);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const getKdsOrders = async (c: Context) => {
  try {
    const result = await pool.query(`
      SELECT po.order_id, po.item_name, po.quantity, po.unit_price, 
             COALESCE(po.order_status, 'Pending') AS order_status, 
             COALESCE(po.kds_status, 'Pending') AS kds_status, 
             COALESCE(po.kds_category, 'Food') AS kds_category, 
             COALESCE(po.ticket_number, 'KDS-' || po.order_id) AS ticket_number, 
             po.special_notes, 
             COALESCE(po.prep_time_minutes, 15) AS prep_time_minutes,
             po.ordered_at AT TIME ZONE 'UTC' AS ordered_at,
             po.table_number, po.waiter_name, po.waiter_id,
             CASE 
               WHEN po.reservation_id IS NOT NULL AND g.full_name IS NOT NULL THEN g.full_name
               ELSE NULL 
             END AS guest_name, 
             CASE 
               WHEN po.table_number IS NOT NULL AND po.table_number != '' THEN po.table_number
               WHEN r.room_number IS NOT NULL THEN r.room_number
               ELSE 'Bar/Restaurant'
             END AS room_number
      FROM pos_orders po
      LEFT JOIN reservations res ON po.reservation_id = res.reservation_id
      LEFT JOIN guests g ON res.guest_id = g.guest_id
      LEFT JOIN rooms r ON res.room_id = r.room_id
      WHERE COALESCE(po.kds_status, 'Pending') IN ('Pending', 'In Progress', 'Ready')
         OR (po.kds_status = 'Served' AND po.ordered_at >= NOW() - INTERVAL '24 hours')
      ORDER BY 
        CASE 
          WHEN COALESCE(po.kds_status, 'Pending') = 'Pending' THEN 1
          WHEN po.kds_status = 'In Progress' THEN 2
          WHEN po.kds_status = 'Ready' THEN 3
          WHEN po.kds_status = 'Served' THEN 4
          ELSE 5
        END ASC,
        po.ordered_at ASC
    `);
    return c.json({ status: 'success', data: result.rows }, 200);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const updateKdsStatus = async (c: Context) => {
  try {
    const id = c.req.param('id');
    const { kds_status } = await c.req.json();
    const valid = ['Pending', 'In Progress', 'Ready', 'Served'];
    if (!valid.includes(kds_status)) {
      return c.json({ status: 'error', message: 'Invalid kds_status' }, 400);
    }
    if (!id) return c.json({ status: 'error', message: 'Missing order ID' }, 400);
    const numericId = parseInt(id, 10);
    const isNum = !isNaN(numericId) && String(numericId) === String(id);
    const query = kds_status === 'Served'
      ? (isNum
          ? 'UPDATE pos_orders SET kds_status = $1, order_status = \'Served\' WHERE order_id = $2 RETURNING *'
          : 'UPDATE pos_orders SET kds_status = $1, order_status = \'Served\' WHERE ticket_number = $2 RETURNING *')
      : (isNum
          ? 'UPDATE pos_orders SET kds_status = $1 WHERE order_id = $2 RETURNING *'
          : 'UPDATE pos_orders SET kds_status = $1 WHERE ticket_number = $2 RETURNING *');
    const result = await pool.query(query, [kds_status, id]);
    if (result.rows.length === 0) return c.json({ status: 'error', message: 'Order not found' }, 404);
    return c.json({ status: 'success', data: result.rows[0] }, 200);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};


export const startWaiterShift = async (c: Context) => {
  try {
    const { waiter_name, waiter_id, shift_type, opening_cash, notes } = await c.req.json();
    if (!waiter_name) {
      return c.json({ status: 'error', message: 'Waiter name is required' }, 400);
    }
    const query = `
      INSERT INTO waiter_shifts (waiter_name, waiter_id, shift_type, opening_cash, status, notes)
      VALUES ($1, $2, $3, $4, 'Active', $5) RETURNING *;
    `;
    const result = await pool.query(query, [
      waiter_name,
      waiter_id || `W-${Date.now().toString().slice(-4)}`,
      shift_type || 'Morning',
      Number(opening_cash) || 0,
      notes || null,
    ]);
    return c.json({ status: 'success', data: result.rows[0] }, 201);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const endWaiterShift = async (c: Context) => {
  try {
    const shiftId = c.req.param('id');
    const { closing_cash, notes } = await c.req.json();
    const query = `
      UPDATE waiter_shifts 
      SET status = 'Closed', closing_cash = $1, ended_at = CURRENT_TIMESTAMP, notes = COALESCE($2, notes)
      WHERE shift_id = $3 RETURNING *;
    `;
    const result = await pool.query(query, [Number(closing_cash) || 0, notes || null, shiftId]);
    if (result.rows.length === 0) {
      return c.json({ status: 'error', message: 'Shift not found' }, 404);
    }
    return c.json({ status: 'success', data: result.rows[0] }, 200);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const getActiveShifts = async (c: Context) => {
  try {
    const query = `
      SELECT ws.*,
        COUNT(po.order_id) AS total_orders,
        COALESCE(SUM(po.total_price), 0) AS total_sales
      FROM waiter_shifts ws
      LEFT JOIN pos_orders po ON (po.waiter_name = ws.waiter_name AND po.ordered_at >= ws.started_at)
      WHERE ws.status = 'Active'
      GROUP BY ws.shift_id
      ORDER BY ws.started_at DESC;
    `;
    const result = await pool.query(query);
    return c.json({ status: 'success', data: result.rows }, 200);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const getShiftSummary = async (c: Context) => {
  try {
    const query = `
      SELECT ws.*,
        COUNT(po.order_id) AS total_orders,
        COALESCE(SUM(po.total_price), 0) AS total_sales,
        COALESCE(SUM(po.total_price * 0.10), 0) AS estimated_tips
      FROM waiter_shifts ws
      LEFT JOIN pos_orders po ON (po.waiter_name = ws.waiter_name AND po.ordered_at >= ws.started_at)
      GROUP BY ws.shift_id
      ORDER BY ws.started_at DESC LIMIT 50;
    `;
    const result = await pool.query(query);
    return c.json({ status: 'success', data: result.rows }, 200);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};
