import { Hono } from 'hono';
import {
  markAttendance,
  getAttendance,
  updateAttendance,
  deleteAttendance,
  reportShortage,
  getShortages,
  updateShortageStatus,
  deleteShortage
} from '../controllers/attendanceController';

const attendanceRoutes = new Hono();

// Attendance routes
attendanceRoutes.get('/', getAttendance);
attendanceRoutes.post('/', markAttendance);
attendanceRoutes.patch('/:id', updateAttendance);
attendanceRoutes.delete('/:id', deleteAttendance);

// Cash Shortages routes
attendanceRoutes.get('/shortages', getShortages);
attendanceRoutes.post('/shortages', reportShortage);
attendanceRoutes.patch('/shortages/:id', updateShortageStatus);
attendanceRoutes.delete('/shortages/:id', deleteShortage);

export default attendanceRoutes;
