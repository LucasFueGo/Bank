import express from 'express';
import { 
    getAllTransactions, 
    getTransactions,
    getTransactionById,
    getTransactionTypes,
    createTransaction,
    updateTransaction,
    deleteTransaction,
    search,
    getMonthSavings,
    getYearSavings,
    getTransactionForOneSavingAccountMonth,
    getTransactionForOneSavingAccountYear,
    getTotalForOneSavingAccount
} from '../controllers/transactionController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import { transactionSchema } from '../validators/schemas.js';

const router = express.Router();
router.use(authenticateToken);


router.get('/all', getAllTransactions);
router.get('/search/:search', search);
router.get('/types', getTransactionTypes);

router.get('/savings/month', getMonthSavings);
router.get('/savings/year', getYearSavings);
router.get('/savings/accounts/:accountId/month', getTransactionForOneSavingAccountMonth);
router.get('/savings/accounts/:accountId/year', getTransactionForOneSavingAccountYear);
router.get('/savings/accounts/:accountId/total', getTotalForOneSavingAccount);

router.get('/', getTransactions);
router.post('/', validate(transactionSchema), createTransaction);

router.get('/:id', getTransactionById);
router.put('/:id', validate(transactionSchema), updateTransaction);
router.delete('/:id', deleteTransaction);


export default router;