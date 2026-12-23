import express from 'express';
import multer from 'multer';
import { uploadCsv } from '../controllers/csvController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';

const router = express.Router();
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 2 * 1024 * 1024, files: 1 },
});

// Renvoie une erreur JSON propre (et non une page HTML 500) si le fichier est refusé
const uploadFile = (req, res, next) => {
    upload.single('file')(req, res, (err) => {
        if (!err) return next();
        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(413).json({ error: "Fichier trop volumineux (2 Mo maximum)" });
        }
        return res.status(400).json({ error: "Fichier invalide" });
    });
};

router.use(authenticateToken);

router.post('/upload', uploadFile, uploadCsv);
export default router;