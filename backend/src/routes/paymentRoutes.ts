import { Hono } from 'hono';
import {
  getPayments,
  createPayment,
  getInvoices,
  createInvoice,
  initializeChapaPayment,
  verifyChapaPayment,
  savePaymentReceipt,
  verifyPaymentReceipt,
  markReceiptVerified,
} from '../controllers/paymentController';

const paymentRoutes = new Hono();
paymentRoutes.get('/', getPayments);
paymentRoutes.post('/', createPayment);
paymentRoutes.get('/invoices', getInvoices);
paymentRoutes.post('/invoices', createInvoice);
paymentRoutes.post('/chapa/initialize', initializeChapaPayment);
paymentRoutes.get('/chapa/verify/:tx_ref', verifyChapaPayment);
paymentRoutes.post('/receipts', savePaymentReceipt);
paymentRoutes.get('/receipts/verify/:code', verifyPaymentReceipt);
paymentRoutes.post('/receipts/verify/:code/confirm', markReceiptVerified);

export default paymentRoutes;
