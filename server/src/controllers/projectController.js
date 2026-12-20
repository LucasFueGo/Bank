import prisma from '../config/db.js';
import { accessWhere, detachOrphanedGroupTransactions } from '../utils/projectAccess.js';

const round2 = (n) => Math.round(n * 100) / 100;
const SAVINGS = ['EPARGNE', 'DESEPARGNE'];

const userSelect = { select: { id: true, name: true } };

const projectInclude = {
    group: userSelect,
    user: userSelect,
    members: { where: { status: 'ACCEPTED' }, include: { user: userSelect } },
};

const readProjectInput = async (userId, body) => {
    const name = body.name?.trim();
    if (!name) return { error: "Le nom est requis" };

    const targetAmount =
        body.targetAmount === '' || body.targetAmount == null ? null : Number(body.targetAmount);
    if (targetAmount !== null && (isNaN(targetAmount) || targetAmount <= 0)) {
        return { error: "Objectif invalide" };
    }

    let targetDate = null;
    if (body.targetDate) {
        targetDate = new Date(body.targetDate);
        if (isNaN(targetDate.getTime())) return { error: "Échéance invalide" };
    }

    let groupId = null;
    if (body.groupId) {
        groupId = parseInt(body.groupId);
        const group = await prisma.group.findFirst({ where: { id: groupId, userId } });
        if (!group) return { error: "Groupe introuvable ou tu n'en es pas le propriétaire" };
    }

    return { data: { name, targetAmount, targetDate, groupId } };
};

const buildSummaries = async (userId, projects) => {
    if (projects.length === 0) return [];
    
    const projectIds = projects.map((p) => p.id);
    const groupIds = projects.map((p) => p.groupId).filter((id) => id !== null);

    const [contribRows, spentRows] = await Promise.all([
        prisma.transaction.groupBy({
            by: ['projectId', 'userId', 'type'],
            where: { projectId: { in: projectIds }, type: { in: SAVINGS } },
            _sum: { amount: true },
        }),
        groupIds.length > 0
            ? prisma.transaction.groupBy({
                by: ['groupId'],
                where: { groupId: { in: groupIds }, type: 'DEPENSE' },
                _sum: { amount: true },
            })
            : [],
    ]);

    return projects.map((p) => {
        const isOwner = p.userId === userId;

        const participants = new Map([[p.user.id, p.user.name]]);
        p.members.forEach((m) => participants.set(m.user.id, m.user.name));

        const netByUser = new Map([...participants.keys()].map((id) => [id, 0]));
        for (const r of contribRows.filter((r) => r.projectId === p.id)) {
            const sign = r.type === 'EPARGNE' ? 1 : -1;
            netByUser.set(r.userId, (netByUser.get(r.userId) ?? 0) + sign * (r._sum.amount ?? 0));
        }

        const saved = round2([...netByUser.values()].reduce((a, b) => a + b, 0));

        const contributors = [...netByUser.entries()]
            .map(([uid, amount]) => ({
                userId: uid,
                name: participants.get(uid) ?? 'Inconnu',
                amount: round2(amount),
                percent: saved > 0 ? Math.round((amount / saved) * 100) : null,
                isMe: uid === userId,
            }))
            .sort((a, b) => b.amount - a.amount);

            const spent = p.groupId
                ? round2(spentRows.find((r) => r.groupId === p.groupId)?._sum.amount ?? 0)
                : null;

        let remaining = null;
        let progress = null;
        let monthlyNeeded = null;

        if (p.targetAmount != null) {
            remaining = round2(Math.max(p.targetAmount - saved, 0));
            progress = Math.min(Math.max(Math.round((saved / p.targetAmount) * 100), 0), 100);

            if (remaining === 0) {
                monthlyNeeded = 0;
            } else if (p.targetDate) {
                const now = new Date();
                const months =
                    (p.targetDate.getUTCFullYear() - now.getUTCFullYear()) * 12 +
                    (p.targetDate.getUTCMonth() - now.getUTCMonth());
                monthlyNeeded = round2(remaining / Math.max(months, 1));
            }
        }

        return {
            id: p.id,
            name: p.name,
            targetAmount: p.targetAmount,
            targetDate: p.targetDate,
            createdAt: p.createdAt,
            isOwner,
            owner: p.user,
            memberCount: participants.size,
            groupId: p.groupId,
            group: p.group,
            saved, spent, remaining, progress, monthlyNeeded, contributors,
        };
    });
};

export const getProjects = async (req, res) => {
    const userId = req.user.userId;
    try {
        const projects = await prisma.project.findMany({
            where: accessWhere(userId),
            include: projectInclude,
            orderBy: { createdAt: 'desc' },
        });
        res.json(await buildSummaries(userId, projects));
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Erreur récupération projets" });
    }
};


export const getProjectById = async (req, res) => {
    const userId = req.user.userId;
    const id = parseInt(req.params.id);
    try {
        const project = await prisma.project.findFirst({
            where: { id, ...accessWhere(userId) },
            include: projectInclude,
        });
        if (!project) return res.status(404).json({ error: "Projet introuvable" });

        const [summary] = await buildSummaries(userId, [project]);

        const rows = await prisma.transaction.findMany({
            where: { projectId: id },
            orderBy: { date: 'desc' },
            include: { user: { select: { name: true } } },
        });

        // La description d'une transaction bancaire peut contenir des infos privées
        // (commerçant, communication) : on ne la montre qu'à son auteur.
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
        if (project.userId === userId) {
            const pending = await prisma.projectMember.findMany({
                where: { projectId: id, status: 'PENDING' },
                include: { user: userSelect },
            });
            pendingInvitations = pending.map((m) => ({ userId: m.user.id, name: m.user.name }));
        }

        res.json({ ...summary, transactions, pendingInvitations });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Erreur récupération projet" });
    }
};

export const createProject = async (req, res) => {
    const userId = req.user.userId;
    try {
        const { data, error } = await readProjectInput(userId, req.body);
        if (error) return res.status(400).json({ error });

        const project = await prisma.project.create({ data: { ...data, userId } });
        res.status(201).json(project);
    } catch (error) {
        if (error.code === 'P2002') {
            return res.status(409).json({ error: "Ce groupe est déjà lié à un autre projet" });
        }
        console.error(error);
        res.status(500).json({ error: "Erreur création projet" });
    }
};

export const updateProject = async (req, res) => {
    const userId = req.user.userId;
    const id = parseInt(req.params.id);
    try {
        const { data, error } = await readProjectInput(userId, req.body);
        if (error) return res.status(400).json({ error });

        const existing = await prisma.project.findFirst({
            where: { id, userId },
            select: { groupId: true },
        });
        if (!existing) {
            return res.status(404).json({ error: "Projet introuvable ou réservé au propriétaire" });
        }

        const project = await prisma.project.update({ where: { id }, data });

        if (existing.groupId && existing.groupId !== project.groupId) {
            await detachOrphanedGroupTransactions(existing.groupId);
        }

        res.json(project);
    } catch (error) {
        if (error.code === 'P2002') {
            return res.status(409).json({ error: "Ce groupe est déjà lié à un autre projet" });
        }
        console.error(error);
        res.status(500).json({ error: "Erreur modification projet" });
    }
};

export const deleteProject = async (req, res) => {
    const userId = req.user.userId;
    const id = parseInt(req.params.id);
    try {
        const deleted = await prisma.project.delete({ where: { id, userId } });
        await detachOrphanedGroupTransactions(deleted.groupId);
        res.status(200).json(deleted);
    } catch (error) {
        if (error.code === 'P2025') {
            return res.status(404).json({ error: "Projet introuvable ou réservé au propriétaire" });
        }
        console.error(error);
        res.status(500).json({ error: "Erreur suppression projet" });
    }
};

export const inviteMember = async (req, res) => {
    const userId = req.user.userId;
    const id = parseInt(req.params.id);
    const name = req.body.name?.trim();

    if (!name) return res.status(400).json({ error: "Nom d'utilisateur requis" });

    try {
        const project = await prisma.project.findFirst({ where: { id, userId } });
        if (!project) {
            return res.status(404).json({ error: "Projet introuvable ou réservé au propriétaire" });
        }

        const invitee = await prisma.user.findUnique({ where: { name } });
        if (!invitee) return res.status(404).json({ error: "Utilisateur introuvable" });
        if (invitee.id === userId) {
            return res.status(400).json({ error: "Tu es déjà propriétaire de ce projet" });
        }

        await prisma.projectMember.create({ data: { projectId: id, userId: invitee.id } });
        res.status(201).json({ userId: invitee.id, name: invitee.name, status: 'PENDING' });
    } catch (error) {
        if (error.code === 'P2002') {
            return res.status(409).json({ error: "Cet utilisateur est déjà invité" });
        }
        console.error(error);
        res.status(500).json({ error: "Erreur lors de l'invitation" });
    }
};

export const getInvitations = async (req, res) => {
    const userId = req.user.userId;
    try {
        const invitations = await prisma.projectMember.findMany({
            where: { userId, status: 'PENDING' },
            include: { project: { select: { id: true, name: true, groupId: true, user: userSelect } } },
            orderBy: { createdAt: 'desc' },
        });
        res.json(
            invitations.map((i) => ({
                id: i.id,
                projectId: i.project.id,
                projectName: i.project.name,
                invitedBy: i.project.user.name,
                sharesGroup: i.project.groupId !== null,
            }))
        );
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Erreur récupération invitations" });
    }
};

export const acceptInvitation = async (req, res) => {
    const userId = req.user.userId;
    const memberId = parseInt(req.params.memberId);
    try {
        const result = await prisma.projectMember.updateMany({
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

export const declineInvitation = async (req, res) => {
    const userId = req.user.userId;
    const memberId = parseInt(req.params.memberId);
    try {
        const result = await prisma.projectMember.deleteMany({
            where: { id: memberId, userId, status: 'PENDING' },
        });
        if (result.count === 0) return res.status(404).json({ error: "Invitation introuvable" });
        res.status(204).end();
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Erreur lors du refus" });
    }
};

export const removeMember = async (req, res) => {
    const userId = req.user.userId;
    const id = parseInt(req.params.id);
    const targetId = parseInt(req.params.userId);

    try {
        const project = await prisma.project.findFirst({
            where: { id, ...accessWhere(userId) },
            select: { userId: true, groupId: true },
        });
        if (!project) return res.status(404).json({ error: "Projet introuvable" });

        if (targetId === project.userId) {
            return res.status(400).json({ error: "Le propriétaire ne peut pas quitter son projet : supprime-le plutôt" });
        }
        if (project.userId !== userId && targetId !== userId) {
            return res.status(403).json({ error: "Action non autorisée" });
        }

        await prisma.$transaction([
            prisma.transaction.updateMany({
                where: { projectId: id, userId: targetId },
                data: { projectId: null },
            }),
            prisma.projectMember.deleteMany({ where: { projectId: id, userId: targetId } }),
        ]);

        await detachOrphanedGroupTransactions(project.groupId);

        res.status(204).end();
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Erreur lors du retrait du membre" });
    }
};