import { Hono } from 'hono';
import { 
  createPosOrder, 
  getPosOrders, 
  getMenu, 
  addMenuItem, 
  updateMenuItem, 
  deleteMenuItem, 
  getKdsOrders, 
  updateKdsStatus,
  startWaiterShift,
  endWaiterShift,
  getActiveShifts,
  getShiftSummary
} from '../controllers/posController';

const posRoutes = new Hono();
posRoutes.get('/', getPosOrders);
posRoutes.get('/orders', getPosOrders);
posRoutes.post('/', createPosOrder);
posRoutes.post('/orders', createPosOrder);
posRoutes.get('/menu', getMenu);
posRoutes.post('/menu', addMenuItem);
posRoutes.put('/menu/:id', updateMenuItem);
posRoutes.delete('/menu/:id', deleteMenuItem);
posRoutes.get('/kds', getKdsOrders);
posRoutes.patch('/:id/kds-status', updateKdsStatus);

// Waiter & Shift Management Routes
posRoutes.post('/shifts/start', startWaiterShift);
posRoutes.post('/shifts/:id/end', endWaiterShift);
posRoutes.get('/shifts/active', getActiveShifts);
posRoutes.get('/shifts/summary', getShiftSummary);

export default posRoutes;
