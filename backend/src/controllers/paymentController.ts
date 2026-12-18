import { Context } from 'hono';
import pool from '../config/db';

export const getPayments = async (c: Context) => {
  try {
    const query = `
      SELECT p.payment_id, p.amount, p.payment_method, p.payment_status, p.transaction_reference, p.paid_at,
             res.reservation_id, g.full_name AS guest_name
      FROM payments p
      JOIN reservations res ON p.reservation_id = res.reservation_id
      JOIN guests g ON res.guest_id = g.guest_id;
    `;
    const result = await pool.query(query);
    return c.json({ status: 'success', data: result.rows }, 200);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const createPayment = async (c: Context) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { reservation_id, amount, payment_method, transaction_reference } = await c.req.json();

    const paymentQuery = `
      INSERT INTO payments (reservation_id, amount, payment_method, payment_status, transaction_reference)
      VALUES ($1, $2, $3, 'Completed', $4) RETURNING *;
    `;
    const paymentResult = await client.query(paymentQuery, [
      reservation_id, amount, payment_method, transaction_reference,
    ]);

    await client.query(`UPDATE invoices SET invoice_status = 'Paid' WHERE reservation_id = $1`, [reservation_id]);
    await client.query(`UPDATE reservations SET status = 'Checked-Out' WHERE reservation_id = $1`, [reservation_id]);

    await client.query('COMMIT');
    return c.json({
      status: 'success',
      message: 'Payment processed successfully and invoice updated',
      data: paymentResult.rows[0],
    }, 201);
  } catch (error: any) {
    await client.query('ROLLBACK');
    return c.json({ status: 'error', message: error.message }, 500);
  } finally {
    client.release();
  }
};

export const getInvoices = async (c: Context) => {
  try {
    const query = `
      SELECT i.invoice_id, i.total_amount, i.tax_amount, i.discount_amount, i.invoice_status, i.issued_at,
             res.reservation_id, g.full_name AS guest_name, r.room_number
      FROM invoices i
      JOIN reservations res ON i.reservation_id = res.reservation_id
      JOIN guests g ON res.guest_id = g.guest_id
      JOIN rooms r ON res.room_id = r.room_id;
    `;
    const result = await pool.query(query);
    return c.json({ status: 'success', data: result.rows }, 200);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const createInvoice = async (c: Context) => {
  try {
    const { reservation_id, total_amount, tax_amount, discount_amount } = await c.req.json();
    const query = `
      INSERT INTO invoices (reservation_id, total_amount, tax_amount, discount_amount, invoice_status)
      VALUES ($1, $2, $3, $4, 'Unpaid') RETURNING *;
    `;
    const result = await pool.query(query, [
      reservation_id, total_amount, tax_amount || 0.0, discount_amount || 0.0,
    ]);
    return c.json({ status: 'success', message: 'Invoice generated successfully', data: result.rows[0] }, 201);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const initializeChapaPayment = async (c: Context) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    const amount = Number(body.amount || 0);
    const currency = String(body.currency || 'ETB');
    const email = String(body.email || 'guest@goldenhotel.com').trim();
    const first_name = String(body.first_name || 'Golden').trim();
    const last_name = String(body.last_name || 'Guest').trim();
    const phone_number = String(body.phone_number || '0911000000').trim();
    const tx_ref = String(body.tx_ref || `CHAPA-GH-${Date.now()}`);
    const return_url = String(body.return_url || '');
    const callback_url = String(body.callback_url || '');

    if (!amount || amount <= 0) {
      return c.json({ status: 'error', message: 'Valid payment amount is required' }, 400);
    }

    const chapaSecret = process.env.CHAPA_SECRET_KEY;
    const chapaPublic = process.env.CHAPA_PUBLIC_KEY || '';
    if (!chapaSecret) {
      return c.json(
        {
          status: 'success',
          mode: chapaPublic ? 'hosted' : 'sandbox',
          public_key: chapaPublic,
          tx_ref,
          amount,
          currency,
          message: chapaPublic
            ? 'Chapa hosted form ready'
            : 'Chapa sandbox checkout initialized (set CHAPA_PUBLIC_KEY or CHAPA_SECRET_KEY in backend/.env for live Chapa)',
        },
        200
      );
    }

    const chapaRes = await fetch('https://api.chapa.co/v1/transaction/initialize', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${chapaSecret}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: String(amount),
        currency,
        email,
        first_name,
        last_name,
        phone_number,
        tx_ref,
        callback_url: callback_url || undefined,
        return_url: return_url || undefined,
        customization: {
          title: String(body.title || 'Golden Hotel Dining'),
          description: String(body.description || 'Food and beverage order settlement'),
        },
      }),
    });

    const chapaData: any = await chapaRes.json().catch(() => ({}));
    if (!chapaRes.ok || chapaData?.status !== 'success' || !chapaData?.data?.checkout_url) {
      return c.json(
        {
          status: 'error',
          message: chapaData?.message || 'Failed to initialize Chapa transaction',
          details: chapaData,
        },
        400
      );
    }

    return c.json(
      {
        status: 'success',
        mode: 'live',
        tx_ref,
        checkout_url: chapaData.data.checkout_url,
      },
      200
    );
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message || 'Chapa initialization error' }, 500);
  }
};

export const verifyChapaPayment = async (c: Context) => {
  try {
    const txRef = c.req.param('tx_ref');
    if (!txRef) {
      return c.json({ status: 'error', message: 'Transaction reference is required' }, 400);
    }

    const chapaSecret = process.env.CHAPA_SECRET_KEY;
    if (!chapaSecret) {
      return c.json(
        {
          status: 'success',
          mode: 'sandbox',
          verified: true,
          tx_ref: txRef,
        },
        200
      );
    }

    const verifyRes = await fetch(`https://api.chapa.co/v1/transaction/verify/${encodeURIComponent(txRef)}`, {
      headers: {
        Authorization: `Bearer ${chapaSecret}`,
      },
    });
    const verifyData: any = await verifyRes.json().catch(() => ({}));
    if (!verifyRes.ok || verifyData?.status !== 'success') {
      return c.json(
        {
          status: 'error',
          verified: false,
          message: verifyData?.message || 'Chapa verification failed',
        },
        400
      );
    }

    return c.json(
      {
        status: 'success',
        mode: 'live',
        verified: true,
        tx_ref: txRef,
        data: verifyData.data,
      },
      200
    );
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message || 'Chapa verification error' }, 500);
  }
};

export const savePaymentReceipt = async (c: Context) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    const reference = String(body.reference || '').trim();
    if (!reference) {
      return c.json({ status: 'error', message: 'Receipt reference is required' }, 400);
    }

    const query = `
      INSERT INTO payment_receipts (
        reference, receipt_type, guest_name, guest_email, guest_phone,
        location, payment_method, payment_reference, telebirr_reference,
        status_label, subtotal, vat, service_charge, total, currency, items_json
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16::jsonb)
      ON CONFLICT (reference) DO UPDATE SET
        payment_method = EXCLUDED.payment_method,
        payment_reference = COALESCE(EXCLUDED.payment_reference, payment_receipts.payment_reference),
        telebirr_reference = COALESCE(EXCLUDED.telebirr_reference, payment_receipts.telebirr_reference),
        status_label = EXCLUDED.status_label,
        total = EXCLUDED.total
      RETURNING *;
    `;
    const result = await pool.query(query, [
      reference,
      String(body.receiptType || body.receipt_type || 'Dining & Beverage Receipt'),
      String(body.guestName || body.guest_name || 'Golden Guest'),
      body.guestEmail || body.guest_email || null,
      body.guestPhone || body.guest_phone || null,
      String(body.location || ''),
      String(body.paymentMethod || body.payment_method || 'Chapa'),
      body.paymentReference || body.payment_reference || null,
      body.telebirrReference || body.telebirr_reference || null,
      String(body.statusLabel || body.status_label || 'Paid'),
      Number(body.subtotal || 0),
      Number(body.vat || 0),
      Number(body.serviceCharge ?? body.service_charge ?? 0),
      Number(body.total || 0),
      String(body.currency || 'ETB'),
      JSON.stringify(Array.isArray(body.items) ? body.items : []),
    ]);

    return c.json({ status: 'success', data: result.rows[0] }, 201);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message || 'Failed to save payment receipt' }, 500);
  }
};

export const verifyPaymentReceipt = async (c: Context) => {
  try {
    const rawCode = decodeURIComponent(c.req.param('code') || '').trim();
    if (!rawCode) {
      return c.json({ status: 'error', verified: false, message: 'Receipt code is required' }, 400);
    }

    // Check dedicated payment_receipts table first
    const receiptRes = await pool.query(
      `SELECT * FROM payment_receipts
       WHERE UPPER(reference) = UPPER($1)
          OR UPPER(COALESCE(payment_reference, '')) = UPPER($1)
          OR UPPER(COALESCE(telebirr_reference, '')) = UPPER($1)
       ORDER BY receipt_id DESC LIMIT 1`,
      [rawCode]
    );

    if (receiptRes.rows.length > 0) {
      const r = receiptRes.rows[0];
      return c.json(
        {
          status: 'success',
          verified: true,
          source: 'payment_receipts',
          data: {
            reference: r.reference,
            receiptType: r.receipt_type,
            guestName: r.guest_name,
            guestEmail: r.guest_email,
            guestPhone: r.guest_phone,
            location: r.location,
            paymentMethod: r.payment_method,
            paymentReference: r.payment_reference,
            telebirrReference: r.telebirr_reference,
            statusLabel: r.status_label,
            subtotal: Number(r.subtotal || 0),
            vat: Number(r.vat || 0),
            serviceCharge: Number(r.service_charge || 0),
            total: Number(r.total || 0),
            currency: r.currency || 'ETB',
            items: Array.isArray(r.items_json) ? r.items_json : [],
            verifiedBy: r.verified_by || null,
            verifiedAt: r.verified_at || null,
            issuedAt: r.issued_at,
          },
        },
        200
      );
    }

    // Fallback: check POS orders by ticket_number
    const posRes = await pool.query(
      `SELECT * FROM pos_orders WHERE UPPER(COALESCE(ticket_number, '')) = UPPER($1) ORDER BY order_id ASC`,
      [rawCode]
    ).catch(() => ({ rows: [] as any[] }));

    if (posRes.rows.length > 0) {
      const first = posRes.rows[0];
      const items = posRes.rows.map((row: any) => ({
        name: row.item_name,
        qty: Number(row.quantity || 1),
        unitPrice: Number(row.unit_price || 0),
        totalPrice: Number(row.quantity || 1) * Number(row.unit_price || 0),
      }));
      const sub = items.reduce((s: number, it: any) => s + it.totalPrice, 0);
      return c.json(
        {
          status: 'success',
          verified: true,
          source: 'pos_orders',
          data: {
            reference: first.ticket_number || rawCode,
            receiptType: 'Dining & Beverage Receipt',
            guestName: 'Dining Guest',
            location: first.table_number || 'Restaurant',
            paymentMethod: first.order_status || 'POS Order',
            statusLabel: first.kds_status || 'Confirmed',
            subtotal: sub,
            total: sub,
            currency: 'ETB',
            items,
            issuedAt: first.ordered_at,
          },
        },
        200
      );
    }

    // Fallback: check payments by transaction_reference
    const payRes = await pool.query(
      `SELECT p.*, g.full_name AS guest_name, g.email AS guest_email, g.phone_number AS guest_phone, r.room_number
       FROM payments p
       LEFT JOIN reservations res ON p.reservation_id = res.reservation_id
       LEFT JOIN guests g ON res.guest_id = g.guest_id
       LEFT JOIN rooms r ON res.room_id = r.room_id
       WHERE UPPER(COALESCE(p.transaction_reference, '')) = UPPER($1)
       ORDER BY p.payment_id DESC LIMIT 1`,
      [rawCode]
    ).catch(() => ({ rows: [] as any[] }));

    if (payRes.rows.length > 0) {
      const p = payRes.rows[0];
      return c.json(
        {
          status: 'success',
          verified: true,
          source: 'payments',
          data: {
            reference: p.transaction_reference || rawCode,
            receiptType: 'Room Reservation Receipt',
            guestName: p.guest_name || 'Hotel Guest',
            guestEmail: p.guest_email,
            guestPhone: p.guest_phone,
            location: p.room_number ? `Room ${p.room_number}` : 'Front Desk',
            paymentMethod: p.payment_method || 'Paid',
            paymentReference: p.transaction_reference,
            statusLabel: p.payment_status || 'Completed',
            subtotal: Number(p.amount || 0),
            total: Number(p.amount || 0),
            currency: 'ETB',
            items: [
              {
                name: p.room_number ? `Hotel Stay Settlement - Room ${p.room_number}` : 'Hotel Payment Settlement',
                qty: 1,
                unitPrice: Number(p.amount || 0),
                totalPrice: Number(p.amount || 0),
              },
            ],
            issuedAt: p.paid_at,
          },
        },
        200
      );
    }

    return c.json({ status: 'error', verified: false, message: 'No matching payment receipt found' }, 404);
  } catch (error: any) {
    return c.json({ status: 'error', verified: false, message: error.message || 'Verification error' }, 500);
  }
};

export const markReceiptVerified = async (c: Context) => {
  try {
    const rawCode = decodeURIComponent(c.req.param('code') || '').trim();
    const body = await c.req.json().catch(() => ({}));
    const verifiedBy = String(body.verified_by || body.verifiedBy || 'Hotel Staff').trim();
    if (!rawCode) {
      return c.json({ status: 'error', message: 'Receipt code is required' }, 400);
    }

    const res = await pool.query(
      `UPDATE payment_receipts
       SET verified_by = $1, verified_at = CURRENT_TIMESTAMP
       WHERE UPPER(reference) = UPPER($2)
          OR UPPER(COALESCE(payment_reference, '')) = UPPER($2)
          OR UPPER(COALESCE(telebirr_reference, '')) = UPPER($2)
       RETURNING *`,
      [verifiedBy, rawCode]
    );

    return c.json(
      {
        status: 'success',
        verifiedBy,
        verifiedAt: res.rows[0]?.verified_at || new Date().toISOString(),
        data: res.rows[0] || null,
      },
      200
    );
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message || 'Failed to mark verified' }, 500);
  }
};
