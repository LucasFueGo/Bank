import express from 'express';
import multer from 'multer';
import { uploadCsv } from '../controllers/csvController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

router.use(authenticateToken);

router.post('/upload', upload.single('file'), uploadCsv);
export default router;