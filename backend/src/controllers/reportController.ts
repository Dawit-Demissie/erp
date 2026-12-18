import { Context } from 'hono';
import pool from '../config/db';

export const getFinancialSummaryReport = async (c: Context) => {
  try {
    const revenueRes = await pool.query(
      `SELECT SUM(amount) AS total_revenue FROM payments WHERE payment_status = 'Completed';`
    );
    const roomsRes = await pool.query(`SELECT status, COUNT(*) AS count FROM rooms GROUP BY status;`);
    const resCountRes = await pool.query(`SELECT COUNT(*) AS total_reservations FROM reservations;`);

    // Cash shortages audit summary
    let cashSummary = { total_expected_cash: 0, total_actual_cash: 0, total_cash_shortage: 0, pending_shortages_count: 0 };
    try {
      const shortagesRes = await pool.query(`
        SELECT 
          COALESCE(SUM(expected_amount), 0) AS total_expected_cash,
          COALESCE(SUM(actual_amount), 0) AS total_actual_cash,
          COALESCE(SUM(shortage_amount), 0) AS total_cash_shortage,
          COUNT(*) FILTER (WHERE status = 'Pending Review' OR status = 'Pending') AS pending_shortages_count
        FROM cash_shortages;
      `);
      if (shortagesRes.rows.length > 0) {
        cashSummary = shortagesRes.rows[0];
      }
    } catch {}

    return c.json({
      status: 'success',
      report: {
        total_revenue: revenueRes.rows[0].total_revenue || 0,
        rooms_status_breakdown: roomsRes.rows,
        total_reservations: resCountRes.rows[0].total_reservations,
        cash_shortages_summary: cashSummary,
        generated_at: new Date(),
      },
    }, 200);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

// Report data is always derived on the fly from existing tables — no dedicated
// "report" table is needed. `format` picks how the frontend will render/export it.
export const exportReportData = async (c: Context) => {
  try {
    const format = c.req.query('format'); // 'pdf' | 'excel'
    const paymentsResult = await pool.query(
      'SELECT * FROM payments WHERE payment_status = $1',
      ['Completed']
    );

    return c.json({
      status: 'success',
      message: format === 'excel' ? 'Excel report generated successfully' : 'PDF report generated successfully',
      data: paymentsResult.rows,
    });
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};
