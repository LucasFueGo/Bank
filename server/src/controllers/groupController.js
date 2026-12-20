import prisma from '../config/db.js';
import { groupAccessWhere, detachOrphanedGroupTransactions } from '../utils/projectAccess.js';

const round2 = (n) => Math.round(n * 100) / 100;
const userSelect = { select: { id: true, name: true } };

const memberSelect = { where: { status: 'ACCEPTED' }, include: { user: userSelect } };

const groupInclude = {
    user: userSelect,
    members: memberSelect,
    project: { include: { user: userSelect, members: memberSelect } },
};

const buildGroupSummaries = async (userId, groups) => {
    if (groups.length === 0) return [];

    const rows = await prisma.transaction.groupBy({
        by: ['groupId', 'userId'],
        where: { groupId: { in: groups.map((g) => g.id) }, type: 'DEPENSE' },
        _sum: { amount: true },
    });

    return groups.map((g) => {
        const participants = new Map([[g.user.id, { name: g.user.name, role: 'owner' }]]);
        g.members.forEach((m) =>
            participants.set(m.user.id, { name: m.user.name, role: 'member' })
        );
        if (g.project) {
            const add = (u) => {
                if (!participants.has(u.id)) participants.set(u.id, { name: u.name, role: 'project' });
            };
            add(g.project.user);
            g.project.members.forEach((m) => add(m.user));
        }

        const byUser = new Map([...participants.keys()].map((id) => [id, 0]));
        for (const r of rows.filter((r) => r.groupId === g.id)) {
            byUser.set(r.userId, (byUser.get(r.userId) ?? 0) + (r._sum.amount ?? 0));
        }

        const total = round2([...byUser.values()].reduce((a, b) => a + b, 0));

        const contributors = [...byUser.entries()]
            .map(([uid, amount]) => ({
                userId: uid,
                name: participants.get(uid)?.name ?? 'Inconnu',
                amount: round2(amount),
                percent: total > 0 ? Math.round((amount / total) * 100) : null,
                isMe: uid === userId,
            }))
            .sort((a, b) => b.amount - a.amount);

        return {
            id: g.id,
            name: g.name,
            createdAt: g.createdAt,
            isOwner: g.userId === userId,
            owner: g.user,
            project: g.project ? { id: g.project.id, name: g.project.name } : null,
            members: [...participants].map(([uid, p]) => ({ userId: uid, name: p.name, role: p.role })),
            memberCount: participants.size,
            total,
            contributors,
        };
    });
};

export const createGroup = async (req, res) => {
    const userId = req.user.userId;
    const name = req.body.name?.trim();

    if (!name) return res.status(400).json({ error: "Le nom est requis" });

    try {
        const group = await prisma.group.create({ data: { name, userId } });
        res.status(201).json(group);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Erreur création groupe" });
    }
};

export const getGroups = async (req, res) => {
    const userId = req.user.userId;
    try {
        const groups = await prisma.group.findMany({
            where: groupAccessWhere(userId),
            include: groupInclude,
            orderBy: { createdAt: 'desc' },
        });
        res.json(await buildGroupSummaries(userId, groups));
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Erreur récupération groupes" });
    }
};

export const getGroupById = async (req, res) => {
    const userId = req.user.userId;
    const id = parseInt(req.params.id);

    try {
        const group = await prisma.group.findFirst({
            where: { id, ...groupAccessWhere(userId) },
            include: groupInclude,
        });
        if (!group) return res.status(404).json({ error: "Groupe introuvable" });

        const [summary] = await buildGroupSummaries(userId, [group]);

        const rows = await prisma.transaction.findMany({
            where: { groupId: id },
            orderBy: { date: 'desc' },
            include: { user: { select: { name: true } } },
        });

        const transactions = rows.map((t) => ({
            id: t.id,
            amount: t.amount,
            type: t.type,
            date: t.date,
            userName: t.user.name,
            isMine: t.userId === userId,
            description: t.userId === userId ? t.description : null,
        }));

        let pendingInvitations = [];
        if (group.userId === userId) {
            const pending = await prisma.groupMember.findMany({
                where: { groupId: id, status: 'PENDING' },
                include: { user: userSelect },
            });
            pendingInvitations = pending.map((m) => ({ userId: m.user.id, name: m.user.name }));
        }

        res.json({ ...summary, transactions, pendingInvitations });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Erreur serveur" });
    }
};

export const getGroupStats = async (req, res) => {
    const userId = req.user.userId;
    const id = parseInt(req.params.id);

    try {
        const group = await prisma.group.findFirst({
            where: { id, ...groupAccessWhere(userId) },
            select: { id: true },
        });
        if (!group) return res.status(404).json({ error: "Groupe introuvable" });

        const stats = await prisma.transaction.groupBy({
            by: ['categoryId'],
            where: { groupId: id, type: 'DEPENSE' },
            _sum: { amount: true },
        });

        const categories = await prisma.category.findMany({
            where: { id: { in: stats.map((s) => s.categoryId) } },
        });

        const byName = new Map();
        for (const s of stats) {
            const name = categories.find((c) => c.id === s.categoryId)?.name ?? 'Inconnue';
            byName.set(name, (byName.get(name) ?? 0) + (s._sum.amount ?? 0));
        }

        const formatted = [...byName.entries()]
            .map(([name, value]) => ({ name, value: round2(value) }))
            .sort((a, b) => b.value - a.value);

        res.json(formatted);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Erreur lors du calcul des stats du groupe" });
    }
};

export const deleteGroup = async (req, res) => {
    const userId = req.user.userId;
    const id = parseInt(req.params.id);

    try {
        const deleted = await prisma.group.delete({ where: { id, userId } });
        res.status(200).json(deleted);
    } catch (error) {
        if (error.code === "P2025") {
            return res.status(404).json({ error: "Groupe introuvable ou réservé au propriétaire" });
        }
        console.error(error);
        res.status(500).json({ error: "Erreur lors de la suppression" });
    }
};

// ---------- Membres ----------

export const inviteGroupMember = async (req, res) => {
    const userId = req.user.userId;
    const id = parseInt(req.params.id);
    const name = req.body.name?.trim();

    if (!name) return res.status(400).json({ error: "Nom d'utilisateur requis" });

    try {
        const group = await prisma.group.findFirst({ where: { id, userId } });
        if (!group) {
            return res.status(404).json({ error: "Groupe introuvable ou réservé au propriétaire" });
        }

        const invitee = await prisma.user.findUnique({ where: { name } });
        if (!invitee) return res.status(404).json({ error: "Utilisateur introuvable" });
        if (invitee.id === userId) {
            return res.status(400).json({ error: "Tu es déjà propriétaire de ce groupe" });
        }

        await prisma.groupMember.create({ data: { groupId: id, userId: invitee.id } });
        res.status(201).json({ userId: invitee.id, name: invitee.name, status: 'PENDING' });
    } catch (error) {
        if (error.code === 'P2002') {
            return res.status(409).json({ error: "Cet utilisateur est déjà invité" });
        }
        console.error(error);
        res.status(500).json({ error: "Erreur lors de l'invitation" });
    }
};

export const getGroupInvitations = async (req, res) => {
    const userId = req.user.userId;
    try {
        const invitations = await prisma.groupMember.findMany({
            where: { userId, status: 'PENDING' },
            include: { group: { select: { id: true, name: true, user: userSelect } } },
            orderBy: { createdAt: 'desc' },
        });
        res.json(
            invitations.map((i) => ({
                id: i.id,
                groupId: i.group.id,
                groupName: i.group.name,
                invitedBy: i.group.user.name,
            }))
        );
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Erreur récupération invitations" });
    }
};

export const acceptGroupInvitation = async (req, res) => {
    const userId = req.user.userId;
    const memberId = parseInt(req.params.memberId);
    try {
        const result = await prisma.groupMember.updateMany({
            where: { id: memberId, userId, status: 'PENDING' },
            data: { status: 'ACCEPTED' },
        });
        if (result.count === 0) return res.status(404).json({ error: "Invitation introuvable" });
        res.status(200).json({ accepted: true });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Erreur lors de l'acceptation" });
    }
};

export const declineGroupInvitation = async (req, res) => {
    const userId = req.user.userId;
    const memberId = parseInt(req.params.memberId);
    try {
        const result = await prisma.groupMember.deleteMany({
            where: { id: memberId, userId, status: 'PENDING' },
        });
        if (result.count === 0) return res.status(404).json({ error: "Invitation introuvable" });
        res.status(204).end();
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Erreur lors du refus" });
    }
};

export const removeGroupMember = async (req, res) => {
    const userId = req.user.userId;
    const id = parseInt(req.params.id);
    const targetId = parseInt(req.params.userId);

    try {
        const group = await prisma.group.findFirst({
            where: { id, ...groupAccessWhere(userId) },
            select: { userId: true },
        });
        if (!group) return res.status(404).json({ error: "Groupe introuvable" });

        if (targetId === group.userId) {
            return res.status(400).json({ error: "Le propriétaire ne peut pas quitter son groupe : supprime-le plutôt" });
        }
        if (group.userId !== userId && targetId !== userId) {
            return res.status(403).json({ error: "Action non autorisée" });
        }

        const result = await prisma.groupMember.deleteMany({
            where: { groupId: id, userId: targetId },
        });
        if (result.count === 0) {
            return res.status(400).json({
                error: "Cette personne a accès au groupe via le projet lié : retire-la depuis le projet",
            });
        }

        await detachOrphanedGroupTransactions(id);

        res.status(204).end();
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Erreur lors du retrait du membre" });
    }
};