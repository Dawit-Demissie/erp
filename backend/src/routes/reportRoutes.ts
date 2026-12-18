import { Hono } from 'hono';
import { getFinancialSummaryReport, exportReportData } from '../controllers/reportController';
import { requireRole } from '../middleware/authMiddleware';

const reportRoutes = new Hono();

// Financial reports are restricted to Admin, Manager, and Accountant
reportRoutes.use('/*', requireRole(['Admin', 'Manager', 'Accountant']));

reportRoutes.get('/financial', getFinancialSummaryReport);
reportRoutes.get('/export', exportReportData);

export default reportRoutes;
