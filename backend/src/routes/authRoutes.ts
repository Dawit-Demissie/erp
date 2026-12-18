import { Hono } from 'hono';
import { loginUser, googleAuthLogin, registerUser } from '../controllers/authController';

const authRoutes = new Hono();
authRoutes.post('/login', loginUser);
authRoutes.post('/register', registerUser);
authRoutes.post('/google', googleAuthLogin);

export default authRoutes;
