import { Hono } from 'hono';
import { getUsers, createUser, updateUser, deleteUser } from '../controllers/userController';
import { requireRole } from '../middleware/authMiddleware';

const userRoutes = new Hono();

// User management is restricted to Super Admin only
userRoutes.use('/*', requireRole(['Admin', 'Super Admin', 'Manager']));

userRoutes.get('/', getUsers);
userRoutes.post('/', createUser);
userRoutes.patch('/:id', updateUser);
userRoutes.delete('/:id', deleteUser);

export default userRoutes;
