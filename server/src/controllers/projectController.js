import prisma from '../config/db.js';

const round2 = (n) => Math.round(n * 100) / 100;

// Valide le body de création / modification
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
        // On vérifie que le groupe appartient bien à l'utilisateur
        const group = await prisma.group.findFirst({ where: { id: groupId, userId } });
        if (!group) return { error: "Groupe introuvable" };
    }

    return { data: { name, targetAmount, targetDate, groupId } };
};

// Calcule épargné / dépensé / progression pour une liste de projets (2 requêtes au total)
const buildSummaries = async (userId, projects) => {
    if (projects.length === 0) return [];

    const projectIds = projects.map((p) => p.id);
    const groupIds = projects.map((p) => p.groupId).filter((id) => id !== null);

    const [savingsRows, spentRows] = await Promise.all([
        prisma.transaction.groupBy({
            by: ['projectId', 'type'],
            where: {
                userId,
                projectId: { in: projectIds },
                type: { in: ['EPARGNE', 'DESEPARGNE'] },
            },
            _sum: { amount: true },
        }),
        groupIds.length > 0
            ? prisma.transaction.groupBy({
                by: ['groupId'],
                where: { userId, groupId: { in: groupIds }, type: 'DEPENSE' },
                _sum: { amount: true },
            })
            : [],
    ]);

    return projects.map((p) => {
        const sum = (type) =>
            savingsRows.find((r) => r.projectId === p.id && r.type === type)?._sum.amount ?? 0;

        const saved = round2(sum('EPARGNE') - sum('DESEPARGNE'));
        const spent = p.groupId
            ? round2(spentRows.find((r) => r.groupId === p.groupId)?._sum.amount ?? 0)
            : null; // null = pas de groupe lié

        let remaining = null;
        let progress = null;
        let monthlyNeeded = null;

        if (p.targetAmount != null) {
            remaining = round2(Math.max(p.targetAmount - saved, 0));
            progress = Math.min(Math.round((saved / p.targetAmount) * 100), 100);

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

        return { ...p, saved, spent, remaining, progress, monthlyNeeded };
    });
};

export const getProjects = async (req, res) => {
    const userId = req.user.userId;
    try {
        const projects = await prisma.project.findMany({
            where: { userId },
            include: { group: { select: { id: true, name: true } } },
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
            where: { id, userId },
            include: { group: { select: { id: true, name: true } } },
        });
        if (!project) return res.status(404).json({ error: "Projet introuvable" });

        const [summary] = await buildSummaries(userId, [project]);
        const transactions = await prisma.transaction.findMany({
            where: { userId, projectId: id },
            orderBy: { date: 'desc' },
        });

        res.json({ ...summary, transactions });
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

        const project = await prisma.project.update({ where: { id, userId }, data });
        res.json(project);
    } catch (error) {
        if (error.code === 'P2025') return res.status(404).json({ error: "Projet introuvable" });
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
        res.status(200).json(deleted);
    } catch (error) {
        if (error.code === 'P2025') return res.status(404).json({ error: "Projet introuvable" });
        console.error(error);
        res.status(500).json({ error: "Erreur suppression projet" });
    }
};