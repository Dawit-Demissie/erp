import { Hono } from 'hono';
import { createComplaint, getComplaints, updateComplaint, deleteComplaint } from '../controllers/complaintController';
import { requireRole } from '../middleware/authMiddleware';

const complaintRoutes = new Hono();

// Public: any guest can submit a complaint without auth
complaintRoutes.post('/', createComplaint);

// Protected: only staff can view/update/delete complaints
complaintRoutes.get('/',      requireRole(['Admin', 'Super Admin', 'Hotel Manager', 'Receptionist', 'Manager']), getComplaints);
complaintRoutes.patch('/:id', requireRole(['Admin', 'Super Admin', 'Hotel Manager', 'Receptionist', 'Manager']), updateComplaint);
complaintRoutes.delete('/:id',requireRole(['Admin', 'Super Admin', 'Hotel Manager', 'Manager']), deleteComplaint);

export default complaintRoutes;
