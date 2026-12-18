import { Context } from 'hono';
import pool from '../config/db';

// Looks up an active pricing rule for the given date (holiday-specific first,
// falling back to a general rule) and applies its multiplier to the base price.
async function calculatePriceFromRules(basePrice: number, date: string): Promise<number> {
  let multiplier = 1.0;

  const holidayRule = await pool.query(
    `SELECT price_multiplier FROM ai_dynamic_pricing_rules
     WHERE target_date = $1 AND is_active = TRUE LIMIT 1;`,
    [date]
  );

  if (holidayRule.rows.length > 0) {
    multiplier = parseFloat(holidayRule.rows[0].price_multiplier);
  } else {
    const generalRule = await pool.query(
      `SELECT price_multiplier FROM ai_dynamic_pricing_rules
       WHERE target_date IS NULL AND is_active = TRUE LIMIT 1;`
    );
    if (generalRule.rows.length > 0) {
      multiplier = parseFloat(generalRule.rows[0].price_multiplier);
    }
  }

  return Math.round(basePrice * multiplier);
}

export const calculatePrice = async (c: Context) => {
  try {
    const { basePrice, date } = await c.req.json();
    const finalPrice = await calculatePriceFromRules(basePrice, date);

    return c.json({
      success: true,
      basePrice,
      finalPrice,
      date,
      message: 'Price calculated from active AI/holiday pricing rules',
    });
  } catch (error: any) {
    return c.json({ success: false, error: error.message }, 500);
  }
};

export const getPricingRules = async (c: Context) => {
  try {
    const result = await pool.query('SELECT * FROM ai_dynamic_pricing_rules ORDER BY created_at DESC');
    return c.json({ status: 'success', data: result.rows }, 200);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const createPricingRule = async (c: Context) => {
  try {
    const { rule_name, target_date, traffic_level, price_multiplier } = await c.req.json();
    const query = `
      INSERT INTO ai_dynamic_pricing_rules (rule_name, target_date, traffic_level, price_multiplier)
      VALUES ($1, $2, $3, $4) RETURNING *;
    `;
    const result = await pool.query(query, [rule_name, target_date || null, traffic_level, price_multiplier]);
    return c.json({ status: 'success', message: 'Pricing rule created', data: result.rows[0] }, 201);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

// Used when creating/updating a reservation so the room's final price
// reflects whatever rule is active on the reservation date.
export { calculatePriceFromRules };
