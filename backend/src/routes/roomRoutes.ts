import { Hono } from 'hono';
import {
  getRoomTypes,
  createRoomType,
  getRooms,
  createRoom,
  updateRoom,
  updateRoomStatus,
  deleteRoom,
} from '../controllers/roomController';

const roomRoutes = new Hono();
roomRoutes.get('/types', getRoomTypes);
roomRoutes.post('/types', createRoomType);
roomRoutes.get('/', getRooms);
roomRoutes.post('/', createRoom);
roomRoutes.put('/:id', updateRoom);
roomRoutes.patch('/:id/status', updateRoomStatus);
roomRoutes.delete('/:id', deleteRoom);

export default roomRoutes;
