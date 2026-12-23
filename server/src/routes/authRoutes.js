import express from 'express';
import { login, register, getMe, changePassword } from '../controllers/authController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import { loginLimiter, registerLimiter, passwordLimiter } from '../middleware/rateLimiter.js';
import { loginSchema, registerSchema } from '../validators/schemas.js';

const router = express.Router();
router.post('/login', loginLimiter, validate(loginSchema), login);
router.post('/register', registerLimiter, validate(registerSchema), register);
router.get('/me',authenticateToken, getMe);
router.put('/password', authenticateToken, passwordLimiter, changePassword);

export default router;