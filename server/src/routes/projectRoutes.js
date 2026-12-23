import express from 'express';
import { 
    getProjects, 
    getProjectById, 
    createProject,
    updateProject,
    deleteProject,
    getInvitations,
    acceptInvitation,
    declineInvitation,
    inviteMember,
    removeMember
} from '../controllers/projectController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import { inviteLimiter } from '../middleware/rateLimiter.js';
import { inviteSchema } from '../validators/schemas.js';

const router = express.Router();
router.use(authenticateToken);

router.get('/invitations', getInvitations);
router.post('/invitations/:memberId/accept', acceptInvitation);
router.delete('/invitations/:memberId', declineInvitation);

router.get('/', getProjects);
router.get('/:id', getProjectById);
router.post('/', createProject);
router.put('/:id', updateProject);
router.delete('/:id', deleteProject);

router.post('/:id/members', inviteLimiter, validate(inviteSchema), inviteMember);
router.delete('/:id/members/:userId', removeMember);

export default router;