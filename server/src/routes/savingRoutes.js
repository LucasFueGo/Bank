import express from 'express';
import { 
    getSavingsAccounts,
    addSavingsAccount,
    deleteSavingsAccount
} from '../controllers/savingController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';

const router = express.Router();
router.use(authenticateToken);

router.get("/", getSavingsAccounts);
router.post("/", addSavingsAccount);
router.delete("/:id", deleteSavingsAccount);

export default router;