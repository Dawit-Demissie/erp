import { Hono } from 'hono';
import {
  getNotifications,
  createNotification,
  markNotificationRead,
  markAllNotificationsRead,
  clearAllNotifications,
} from '../controllers/notificationController';

const notificationRoutes = new Hono();

notificationRoutes.get('/', getNotifications);
notificationRoutes.post('/', createNotification);
notificationRoutes.patch('/:id/read', markNotificationRead);
notificationRoutes.post('/mark-all-read', markAllNotificationsRead);
notificationRoutes.delete('/', clearAllNotifications);

export default notificationRoutes;
