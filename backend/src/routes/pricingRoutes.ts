import { Hono } from 'hono';
import { calculatePrice, getPricingRules, createPricingRule } from '../controllers/pricingController';

const pricingRoutes = new Hono();
pricingRoutes.post('/calculate', calculatePrice);
pricingRoutes.get('/rules', getPricingRules);
pricingRoutes.post('/rules', createPricingRule);

export default pricingRoutes;
