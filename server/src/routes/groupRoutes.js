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

const router = express.Router();
router.use(authenticateToken);

router.get('/invitations', getGroupInvitations);
router.post('/invitations/:memberId/accept', acceptGroupInvitation);
router.delete('/invitations/:memberId', declineGroupInvitation);

router.post('/', createGroup);
router.get('/', getGroups);
router.get('/:id', getGroupById);
router.get('/:id/stats', getGroupStats);
router.delete('/:id', deleteGroup);

router.post('/:id/members', inviteGroupMember);
router.delete('/:id/members/:userId', removeGroupMember);

export default router;