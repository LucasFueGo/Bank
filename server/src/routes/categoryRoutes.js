import express from 'express';
import { createCategory, getCategories, getCategoryById } from '../controllers/categoryController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import { categorySchema } from '../validators/schemas.js';

const router = express.Router();
router.use(authenticateToken);

router.post('/', validate(categorySchema), createCategory);
router.get('/', getCategories);
router.get('/:id', getCategoryById);

export default router;