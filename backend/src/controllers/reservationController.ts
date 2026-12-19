import { Context } from 'hono';
import pool from '../config/db';

export const getGuests = async (c: Context) => {
  try {
    const result = await pool.query('SELECT * FROM guests ORDER BY guest_id DESC');
    return c.json({ status: 'success', data: result.rows }, 200);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const createGuest = async (c: Context) => {
  try {
    const { full_name, email, phone_number, identification_type, identification_number, id_front_image, id_back_image } = await c.req.json();
    const query = `
      INSERT INTO guests (full_name, email, phone_number, identification_type, identification_number, id_front_image, id_back_image)
      VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *;
    `;
    const result = await pool.query(query, [
      full_name, email, phone_number, identification_type || 'National ID / Fayda', identification_number, id_front_image || null, id_back_image || null
    ]);
    return c.json({ status: 'success', message: 'Guest registered successfully', data: result.rows[0] }, 201);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const updateGuest = async (c: Context) => {
  try {
    const id = c.req.param('id');
    const { full_name, email, phone_number, identification_type, identification_number, id_front_image, id_back_image } = await c.req.json();
    const query = `
      UPDATE guests 
      SET full_name = COALESCE($1, full_name),
          email = COALESCE($2, email),
          phone_number = COALESCE($3, phone_number),
          identification_type = COALESCE($4, identification_type),
          identification_number = COALESCE($5, identification_number),
          id_front_image = COALESCE($6, id_front_image),
          id_back_image = COALESCE($7, id_back_image)
      WHERE guest_id = $8 RETURNING *;
    `;
    const result = await pool.query(query, [
      full_name, email, phone_number, identification_type, identification_number, id_front_image, id_back_image, id
    ]);
    if (result.rows.length === 0) {
      return c.json({ status: 'error', message: 'Guest not found' }, 404);
    }
    return c.json({ status: 'success', data: result.rows[0] }, 200);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const getReservations = async (c: Context) => {
  try {
    // Performance optimization: Do NOT transfer large base64 KYC images inline.
    // Instead, return a lightweight URL reference for images > 500 chars (base64 data URIs).
    // Short URL strings (e.g. unsplash links) are returned as-is.
    const query = `
      SELECT res.reservation_id, res.check_in_date, res.check_out_date, res.status, res.total_amount,
             res.notes, res.guests_count, res.created_at,
             COALESCE(g.full_name, 'Guest') AS guest_name, 
             COALESCE(g.phone_number, '') AS guest_phone,
             COALESCE(g.email, '') AS guest_email,
             COALESCE(g.identification_number, '') AS guest_id_number,
             COALESCE(g.identification_type, 'National ID / Fayda') AS identification_type,
             CASE 
               WHEN LENGTH(COALESCE(res.id_front_image, g.id_front_image, '')) > 500 
               THEN '/api/reservations/' || res.reservation_id || '/kyc/front'
               ELSE COALESCE(res.id_front_image, g.id_front_image)
             END AS id_front_image,
             CASE 
               WHEN LENGTH(COALESCE(res.id_back_image, g.id_back_image, '')) > 500 
               THEN '/api/reservations/' || res.reservation_id || '/kyc/back'
               ELSE COALESCE(res.id_back_image, g.id_back_image)
             END AS id_back_image,
             COALESCE(r.room_number, '101') AS room_number, 
             u.full_name AS created_by_user
      FROM reservations res
      LEFT JOIN guests g ON res.guest_id = g.guest_id
      LEFT JOIN rooms r ON res.room_id = r.room_id
      LEFT JOIN users u ON res.created_by = u.user_id
      ORDER BY res.reservation_id DESC;
    `;
    const result = await pool.query(query);
    return c.json({ status: 'success', data: result.rows }, 200);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

// ── Serve individual KYC images on demand (lazy load) ─────────────────────────
export const getReservationKycImage = async (c: Context) => {
  try {
    const id = c.req.param('id');
    const side = c.req.param('side'); // 'front' or 'back'

    const column = side === 'back' ? 'id_back_image' : 'id_front_image';
    const result = await pool.query(
      `SELECT COALESCE(res.${column}, g.${column}) AS image_data
       FROM reservations res
       LEFT JOIN guests g ON res.guest_id = g.guest_id
       WHERE res.reservation_id = $1`,
      [id]
    );

    if (result.rows.length === 0 || !result.rows[0].image_data) {
      return c.json({ status: 'error', message: 'Image not found' }, 404);
    }

    const imageData: string = result.rows[0].image_data;

    // If it's a base64 data URI, decode and serve as binary image
    if (imageData.startsWith('data:image')) {
      const mimeMatch = imageData.match(/data:(image\/[^;]+);base64,/);
      const mimeType = mimeMatch ? mimeMatch[1] : 'image/png';
      const base64Data = imageData.replace(/^data:image\/[^;]+;base64,/, '');
      const buffer = Buffer.from(base64Data, 'base64');

      c.header('Content-Type', mimeType);
      c.header('Cache-Control', 'public, max-age=86400'); // Cache for 24h
      c.header('Content-Length', String(buffer.length));
      return c.body(buffer);
    }

    // Otherwise it's a URL — redirect to it
    return c.redirect(imageData, 302);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

// Uses a DB transaction so the reservation + room-status update never end up inconsistent.
export const createReservation = async (c: Context) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const body = await c.req.json();
    let { guest_id, room_id, check_in_date, check_out_date, total_amount, created_by, guest_name, phone_number, email, notes, guests_count } = body;
    const rawNotes = (notes || body.special_requests || '').toString().trim();
    const refCode = (body.reference_code || body.booking_code || `GH-${Math.floor(100000 + Math.random() * 900000)}`).toString().trim();
    notes = rawNotes.includes('Ref:')
      ? rawNotes
      : `Ref: ${refCode}${rawNotes ? ` • ${rawNotes}` : ''}`;
    const idNumber = body.id_number || body.guest_id_number || body.identification_number || null;
    const idType = body.identification_type || 'National ID / Fayda';
    const idFront = body.id_front_image || null;
    const idBack = body.id_back_image || null;

    // If booking from public website without guest_id, find or create guest automatically
    if (!guest_id && (guest_name || body.full_name)) {
      const gName = (guest_name || body.full_name || 'Valued Guest').trim();
      let gPhone = (phone_number || body.guest_phone || '+251 0911234567').trim();
      const gEmail = email || body.guest_email || 'guest@goldenhotel.com';

      const existingGuest = await client.query(
        `SELECT guest_id FROM guests 
         WHERE phone_number = $1 
            OR (email = $2 AND email IS NOT NULL AND email != '' AND email != 'guest@goldenhotel.com')
            OR (LOWER(TRIM(full_name)) = LOWER(TRIM($3)) AND full_name IS NOT NULL AND TRIM(full_name) != '')
         ORDER BY guest_id ASC LIMIT 1`,
        [gPhone, gEmail, gName]
      );

      if (existingGuest.rows.length > 0) {
        guest_id = existingGuest.rows[0].guest_id;
        if (idNumber || idFront || idBack || idType) {
          await client.query(
            `UPDATE guests 
             SET identification_number = COALESCE($1, identification_number),
                 identification_type = COALESCE($2, identification_type),
                 id_front_image = COALESCE($3, id_front_image),
                 id_back_image = COALESCE($4, id_back_image)
             WHERE guest_id = $5`,
            [idNumber, idType, idFront, idBack, guest_id]
          );
        }
      } else {
        const newGuest = await client.query(
          'INSERT INTO guests (full_name, email, phone_number, identification_type, identification_number, id_front_image, id_back_image) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING guest_id',
          [gName, gEmail, gPhone, idType, idNumber, idFront, idBack]
        );
        guest_id = newGuest.rows[0].guest_id;
      }
    }

    // If room_id is not specified, resolve by room_number first
    if (!room_id && (body.room_number || body.roomNumber)) {
      const targetRoomNum = String(body.room_number || body.roomNumber).trim();
      const matchRoom = await client.query(
        'SELECT room_id FROM rooms WHERE room_number = $1 LIMIT 1',
        [targetRoomNum]
      );
      if (matchRoom.rows.length > 0) {
        room_id = matchRoom.rows[0].room_id;
      }
    }

    // If still not specified, assign the first available room or default room
    if (!room_id) {
      const availRoom = await client.query(
        "SELECT room_id FROM rooms WHERE status = 'Available' LIMIT 1"
      );
      if (availRoom.rows.length > 0) {
        room_id = availRoom.rows[0].room_id;
      } else {
        const anyRoom = await client.query("SELECT room_id FROM rooms LIMIT 1");
        room_id = anyRoom.rows.length > 0 ? anyRoom.rows[0].room_id : 1;
      }
    }

    // ── STRICT ROOM AVAILABILITY / DUPLICATE PREVENTION ───────
    const roomCheck = await client.query(
      'SELECT room_id, room_number, status FROM rooms WHERE room_id = $1 LIMIT 1',
      [room_id]
    );
    const roomData = roomCheck.rows[0];
    const roomNum = roomData ? roomData.room_number : (body.room_number || 'Room');

    // Check if room is already occupied or already has an active Confirmed or Checked-In booking
    const conflictCheck = await client.query(
      `SELECT r.reservation_id, r.status, g.full_name AS guest_name 
       FROM reservations r
       LEFT JOIN guests g ON r.guest_id = g.guest_id
       WHERE r.room_id = $1 
         AND r.status IN ('Confirmed', 'Checked-In')
       LIMIT 1`,
      [room_id]
    );

    if (conflictCheck.rows.length > 0) {
      await client.query('ROLLBACK');
      const conflictGuest = conflictCheck.rows[0].guest_name || 'Another Guest';
      return c.json({
        status: 'error',
        code: 'ROOM_ALREADY_RESERVED',
        message: `ይህ ክፍል (ክፍል ${roomNum}) ቀደም ሲል በ${conflictGuest} ተይዟል (Room ${roomNum} is already reserved by ${conflictGuest})! እባክዎ ሌላ ክፍት ክፍል ይምረጡ።`,
        room_number: roomNum,
      }, 409);
    }

    const reservationQuery = `
      INSERT INTO reservations (guest_id, room_id, check_in_date, check_out_date, total_amount, created_by, status, id_front_image, id_back_image, notes, guests_count)
      VALUES ($1, $2, $3, $4, $5, $6, 'Confirmed', $7, $8, $9, $10) RETURNING *;
    `;
    const reservationResult = await client.query(reservationQuery, [
      guest_id || 1, 
      room_id, 
      check_in_date || new Date().toISOString().slice(0, 10), 
      check_out_date || new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10), 
      total_amount || 450, 
      created_by || null,
      idFront,
      idBack,
      notes || null,
      guests_count ? parseInt(String(guests_count), 10) : 1
    ]);

    await client.query("UPDATE rooms SET status = 'Occupied' WHERE room_id = $1", [room_id]);

    // Persist notification for new guest booking/arrival to notifications table
    const createdRes = reservationResult.rows[0];
    const notifId = `res-${createdRes.reservation_id}`;
    const isDirectCheckIn = (body.status === 'Checked-In');
    const finalGuestName = (guest_name || body.full_name || body.guestName || 'Valued Guest').trim();
    const notifTitle = isDirectCheckIn
      ? `እንግዳ ገብቷል (ክፍል ${roomNum})`
      : `አዲስ የእንግዳ ምዝገባ (ክፍል ${roomNum})`;
    const notifMsg = isDirectCheckIn
      ? `እንግዳ ${finalGuestName} ወደ ክፍል ${roomNum} ገብቷል።`
      : `አዲስ እንግዳ ${finalGuestName} ለክፍል ${roomNum} ተመዝግቧል፤ መግቢያ ይጠብቃል።`;
    const notifType = isDirectCheckIn ? 'success' : 'info';
    const targetRoles = ['Receptionist', 'Front Desk', 'Hotel Manager', 'Manager', 'Super Admin'];
    if (isDirectCheckIn) {
      targetRoles.push('Housekeeping');
    }

    try {
      await client.query(`
        INSERT INTO notifications (id, type, category, title, message, target_roles, is_read, created_at)
        VALUES ($1, $2, 'frontdesk', $3, $4, $5, FALSE, CURRENT_TIMESTAMP)
        ON CONFLICT (id) DO NOTHING;
      `, [notifId, notifType, notifTitle, notifMsg, targetRoles]);
    } catch {
      // Do not block reservation creation if notification insertion fails
    }

    await client.query('COMMIT');

    return c.json({
      status: 'success',
      message: 'Reservation created and room status updated to Occupied',
      data: reservationResult.rows[0],
    }, 201);
  } catch (error: any) {
    await client.query('ROLLBACK');
    return c.json({ status: 'error', message: error.message }, 500);
  } finally {
    client.release();
  }
};

export const updateReservation = async (c: Context) => {
  const client = await pool.connect();
  try {
    const id = c.req.param('id');
    const body = await c.req.json();
    const {
      status,
      notes,
      total_amount,
      check_in_date,
      check_out_date,
      guests_count,
      guest_name,
      full_name,
      phone_number,
      guest_phone,
      email,
      guest_email,
      identification_number,
      guest_id_number,
      identification_type,
      room_id,
      room_number,
      id_front_image,
      id_back_image,
    } = body;

    await client.query('BEGIN');

    // 1. Fetch current reservation to get guest_id and current room_id
    const currentRes = await client.query('SELECT * FROM reservations WHERE reservation_id = $1', [id]);
    if (currentRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return c.json({ status: 'error', message: 'Reservation not found' }, 404);
    }
    const existing = currentRes.rows[0];

    // 2. Update linked guest record if guest fields are present
    const gName = guest_name || full_name;
    const gPhone = phone_number || guest_phone;
    const gEmail = email || guest_email;
    const gIdNum = identification_number || guest_id_number;
    const gIdType = identification_type;

    if (existing.guest_id && (gName || gPhone || gEmail || gIdNum || gIdType || id_front_image || id_back_image)) {
      await client.query(
        `UPDATE guests
         SET full_name = COALESCE($1, full_name),
             phone_number = COALESCE($2, phone_number),
             email = COALESCE($3, email),
             identification_number = COALESCE($4, identification_number),
             identification_type = COALESCE($5, identification_type),
             id_front_image = COALESCE($6, id_front_image),
             id_back_image = COALESCE($7, id_back_image)
         WHERE guest_id = $8`,
        [gName || null, gPhone || null, gEmail || null, gIdNum || null, gIdType || null, id_front_image || null, id_back_image || null, existing.guest_id]
      );
    }

    // 3. Resolve room_id if room_number was provided
    let targetRoomId = room_id !== undefined ? room_id : existing.room_id;
    if (room_number && !room_id) {
      const roomLookup = await client.query('SELECT room_id FROM rooms WHERE room_number = $1 LIMIT 1', [room_number]);
      if (roomLookup.rows.length > 0) {
        targetRoomId = roomLookup.rows[0].room_id;
      }
    }

    // 4. Update reservation fields
    const updates: string[] = [];
    const values: any[] = [];
    let pIdx = 1;

    if (status !== undefined) {
      updates.push(`status = $${pIdx++}`);
      values.push(status);
    }
    if (notes !== undefined) {
      updates.push(`notes = $${pIdx++}`);
      values.push(notes);
    }
    if (total_amount !== undefined) {
      updates.push(`total_amount = $${pIdx++}`);
      values.push(total_amount);
    }
    if (check_in_date !== undefined) {
      updates.push(`check_in_date = $${pIdx++}`);
      values.push(check_in_date);
    }
    if (check_out_date !== undefined) {
      updates.push(`check_out_date = $${pIdx++}`);
      values.push(check_out_date);
    }
    if (guests_count !== undefined) {
      updates.push(`guests_count = $${pIdx++}`);
      values.push(parseInt(String(guests_count), 10));
    }
    if (targetRoomId !== existing.room_id) {
      updates.push(`room_id = $${pIdx++}`);
      values.push(targetRoomId);
    }
    if (id_front_image !== undefined) {
      updates.push(`id_front_image = $${pIdx++}`);
      values.push(id_front_image);
    }
    if (id_back_image !== undefined) {
      updates.push(`id_back_image = $${pIdx++}`);
      values.push(id_back_image);
    }

    if (updates.length > 0) {
      values.push(id);
      const query = `UPDATE reservations SET ${updates.join(', ')}, updated_at = NOW() WHERE reservation_id = $${pIdx} RETURNING *`;
      await client.query(query, values);
    }

    // 5. Room status synchronization
    if (targetRoomId !== existing.room_id && existing.room_id) {
      // Release old room
      await client.query("UPDATE rooms SET status = 'Available' WHERE room_id = $1", [existing.room_id]);
    }

    const currentStatus = status || existing.status;
    if (currentStatus === 'Checked-Out' || currentStatus === 'Cancelled') {
      if (targetRoomId) {
        await client.query("UPDATE rooms SET status = 'Available' WHERE room_id = $1", [targetRoomId]);
      }
    } else if (currentStatus === 'Checked-In' || currentStatus === 'Confirmed') {
      if (targetRoomId) {
        await client.query("UPDATE rooms SET status = 'Occupied' WHERE room_id = $1", [targetRoomId]);
      }
    }

    // Generate notification on status changes (Checked-In, Checked-Out)
    try {
      const roomNumRes = await client.query('SELECT room_number FROM rooms WHERE room_id = $1 LIMIT 1', [targetRoomId]);
      const activeRoomNum = roomNumRes.rows[0]?.room_number || existing.room_number || 'Room';
      const activeGuestName = gName || existing.guest_name || 'Guest';

      if (currentStatus === 'Checked-In' && existing.status !== 'Checked-In') {
        await client.query(`
          INSERT INTO notifications (id, type, category, title, message, target_roles, is_read, created_at)
          VALUES ($1, 'success', 'frontdesk', $2, $3, $4, FALSE, CURRENT_TIMESTAMP)
          ON CONFLICT (id) DO UPDATE SET is_read = FALSE, created_at = CURRENT_TIMESTAMP;
        `, [
          `checkin-${id}`,
          `እንግዳ ገብቷል (ክፍል ${activeRoomNum})`,
          `እንግዳ ${activeGuestName} ወደ ክፍል ${activeRoomNum} ገብቷል።`,
          ['Receptionist', 'Front Desk', 'Housekeeping', 'Hotel Manager', 'Manager', 'Super Admin']
        ]);
      } else if (currentStatus === 'Checked-Out' && existing.status !== 'Checked-Out') {
        await client.query(`
          INSERT INTO notifications (id, type, category, title, message, target_roles, is_read, created_at)
          VALUES ($1, 'warning', 'housekeeping', $2, $3, $4, FALSE, CURRENT_TIMESTAMP)
          ON CONFLICT (id) DO UPDATE SET is_read = FALSE, created_at = CURRENT_TIMESTAMP;
        `, [
          `hk-turnover-${id}`,
          `አስቸኳይ የክፍል ጽዳት (ክፍል ${activeRoomNum})`,
          `እንግዳ ${activeGuestName} ከክፍል ${activeRoomNum} ወጥቷል፤ አስቸኳይ ጽዳትና ፍተሻ ያስፈልጋል።`,
          ['Housekeeping', 'Housekeeper', 'Receptionist', 'Front Desk', 'Hotel Manager', 'Manager', 'Super Admin']
        ]);
      }
    } catch {
      // Do not block update
    }

    await client.query('COMMIT');

    // 6. Return fully joined updated reservation
    const joinedQuery = `
      SELECT res.reservation_id, res.check_in_date, res.check_out_date, res.status, res.total_amount,
             res.notes, res.guests_count, res.created_at,
             COALESCE(g.full_name, 'Guest') AS guest_name, 
             COALESCE(g.phone_number, '') AS guest_phone,
             COALESCE(g.email, '') AS guest_email,
             COALESCE(g.identification_number, '') AS guest_id_number,
             COALESCE(g.identification_type, 'National ID / Fayda') AS identification_type,
             CASE 
               WHEN LENGTH(COALESCE(res.id_front_image, g.id_front_image, '')) > 500 
               THEN '/api/reservations/' || res.reservation_id || '/kyc/front'
               ELSE COALESCE(res.id_front_image, g.id_front_image)
             END AS id_front_image,
             CASE 
               WHEN LENGTH(COALESCE(res.id_back_image, g.id_back_image, '')) > 500 
               THEN '/api/reservations/' || res.reservation_id || '/kyc/back'
               ELSE COALESCE(res.id_back_image, g.id_back_image)
             END AS id_back_image,
             COALESCE(r.room_number, '101') AS room_number,
             res.room_id,
             u.full_name AS created_by_user
      FROM reservations res
      LEFT JOIN guests g ON res.guest_id = g.guest_id
      LEFT JOIN rooms r ON res.room_id = r.room_id
      LEFT JOIN users u ON res.created_by = u.user_id
      WHERE res.reservation_id = $1
    `;
    const finalResult = await pool.query(joinedQuery, [id]);

    return c.json({
      status: 'success',
      message: 'Reservation and guest information updated successfully',
      data: finalResult.rows[0],
    }, 200);
  } catch (error: any) {
    await client.query('ROLLBACK');
    return c.json({ status: 'error', message: error.message }, 500);
  } finally {
    client.release();
  }
};

export const checkoutReservation = async (c: Context) => {
  const client = await pool.connect();
  try {
    const id = c.req.param('id');
    await client.query('BEGIN');
    const resResult = await client.query(
      "UPDATE reservations SET status = 'Checked-Out', updated_at = NOW() WHERE reservation_id = $1 RETURNING room_id",
      [id]
    );
    if (resResult.rows.length > 0 && resResult.rows[0].room_id) {
      await client.query(
        "UPDATE rooms SET status = 'Cleaning', updated_at = NOW() WHERE room_id = $1",
        [resResult.rows[0].room_id]
      );
    }
    await client.query('COMMIT');
    return c.json({
      status: 'success',
      message: 'Guest checked out successfully and room queued for Housekeeping cleaning',
    });
  } catch (error: any) {
    await client.query('ROLLBACK');
    return c.json({ status: 'error', message: error.message }, 500);
  } finally {
    client.release();
  }
};

export const deleteReservation = async (c: Context) => {
  const client = await pool.connect();
  try {
    const id = c.req.param('id') || '';
    const numId = parseInt(id, 10);

    if (isNaN(numId)) {
      return c.json({ status: 'success', message: 'Reservation removed' }, 200);
    }

    await client.query('BEGIN');

    // 1. Delete dependent POS order items & orders
    await client.query(`
      DELETE FROM pos_order_items 
      WHERE order_id IN (SELECT order_id FROM pos_orders WHERE reservation_id = $1);
    `, [numId]);
    await client.query('DELETE FROM pos_orders WHERE reservation_id = $1;', [numId]);

    // 2. Delete dependent payments and invoices
    await client.query('DELETE FROM payments WHERE reservation_id = $1;', [numId]);
    await client.query('DELETE FROM invoices WHERE reservation_id = $1;', [numId]);

    // 3. Delete dependent notifications
    await client.query(`
      DELETE FROM notifications 
      WHERE id = $1 OR id = $2 OR id = $3;
    `, [`res-${numId}`, `res-arrival-${numId}`, `res-checkin-${numId}`]);

    // 4. Delete the reservation and release room
    const resResult = await client.query(
      'DELETE FROM reservations WHERE reservation_id = $1 RETURNING room_id, guest_id',
      [numId]
    );

    if (resResult.rows.length > 0) {
      const { room_id } = resResult.rows[0];
      if (room_id) {
        // Free room only if no other active reservation occupies it
        const activeOther = await client.query(`
          SELECT 1 FROM reservations 
          WHERE room_id = $1 AND status IN ('Confirmed', 'Checked-In')
          LIMIT 1;
        `, [room_id]);
        if (activeOther.rows.length === 0) {
          await client.query("UPDATE rooms SET status = 'Available' WHERE room_id = $1", [room_id]);
        }
      }
    }

    await client.query('COMMIT');
    return c.json({ status: 'success', message: 'Reservation deleted and room released' }, 200);
  } catch (error: any) {
    await client.query('ROLLBACK');
    return c.json({ status: 'error', message: error.message }, 500);
  } finally {
    client.release();
  }
};
