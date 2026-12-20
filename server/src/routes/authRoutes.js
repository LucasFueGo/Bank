import express from 'express';
import { rateLimit } from 'express-rate-limit'
import { login, register, getMe, changePassword } from '../controllers/authController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';

const passwordLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10 });

const router = express.Router();
router.post('/login', login);
router.post('/register', register);
router.get('/me',authenticateToken, getMe);
router.put('/password', authenticateToken, passwordLimiter, changePassword);

export default router;