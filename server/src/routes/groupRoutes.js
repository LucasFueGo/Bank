import express from 'express';
import {
    createGroup,
    getGroups,
    getGroupById,
    getGroupStats,
    deleteGroup,
    inviteGroupMember,
    getGroupInvitations,
    acceptGroupInvitation,
    declineGroupInvitation,
    removeGroupMember
} from '../controllers/groupController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import { inviteLimiter } from '../middleware/rateLimiter.js';
import { groupSchema, inviteSchema } from '../validators/schemas.js';

const router = express.Router();
router.use(authenticateToken);

router.get('/invitations', getGroupInvitations);
router.post('/invitations/:memberId/accept', acceptGroupInvitation);
router.delete('/invitations/:memberId', declineGroupInvitation);

router.post('/', validate(groupSchema), createGroup);
router.get('/', getGroups);
router.get('/:id', getGroupById);
router.get('/:id/stats', getGroupStats);
router.delete('/:id', deleteGroup);

router.post('/:id/members', inviteLimiter, validate(inviteSchema), inviteGroupMember);
router.delete('/:id/members/:userId', removeGroupMember);

export default router;