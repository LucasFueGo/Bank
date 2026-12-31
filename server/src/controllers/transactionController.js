import prisma from '../config/db.js';
import { TransactionType } from "@prisma/client";
import { accessWhere, groupAccessWhere } from '../utils/projectAccess.js';
import { round2 } from '../utils/math.js';
import { getDefaultCategoryId } from '../utils/categories.js';

const SAVINGS_TYPES = ["EPARGNE", "DESEPARGNE"];
const VALID_TYPES = Object.values(TransactionType);

const resolveProjectId = async (userId, type, projectId) => {
    if (!projectId || !SAVINGS_TYPES.includes(type)) return { projectId: null };

    const project = await prisma.project.findFirst({
        where: { id: parseInt(projectId), ...accessWhere(userId) },
        select: { id: true },
    });
    if (!project) return { error: "Projet introuvable" };

    return { projectId: project.id };
};

const resolveGroupId = async (userId, groupId) => {
    if (!groupId) return { groupId: null };

    const group = await prisma.group.findFirst({
        where: { id: parseInt(groupId), ...groupAccessWhere(userId) },
        select: { id: true },
    });
    if (!group) return { error: "Groupe introuvable" };

    return { groupId: group.id };
};

const resolveCategoryId = async (userId, categoryId) => {
    if (categoryId == null) return { categoryId: await getDefaultCategoryId(userId) };

    const category = await prisma.category.findFirst({
        where: { id: categoryId, userId },
        select: { id: true },
    });
    if (!category) return { error: "Catégorie introuvable" };

    return { categoryId: category.id };
};

const resolveSavingsAccount = async (userId, type, accountId) => {
    if (!SAVINGS_TYPES.includes(type) || accountId === undefined) return { data: {} };
    if (accountId === null) return { data: { counterpartyAccount: null } };

    const account = await prisma.savingsAccount.findFirst({
        where: { id: accountId, userId },
        select: { iban: true },
    });
    if (!account) return { error: "Compte épargne introuvable" };

    return { data: { counterpartyAccount: account.iban } };
};

const fetchSavingsTransactions = (userId, start, end, iban) =>
    prisma.transaction.findMany({
        where: {
            userId,
            type: { in: SAVINGS_TYPES },
            date: { gte: start, lt: end },
            ...(iban && { counterpartyAccount: iban }),
        },
        select: { amount: true, type: true, date: true },
    });

const summarizeSavings = (transactions) => {
    let saved = 0;
    let withdrawn = 0;

    for (const t of transactions) {
        if (t.type === "EPARGNE") saved += t.amount;
        else withdrawn += t.amount;
    }

    return {
        saved: round2(saved),
        withdrawn: round2(withdrawn),
        net: round2(saved - withdrawn),
    };
};

export const getAllTransactions = async (req, res) => {
    try {
        const transactions = await prisma.transaction.findMany({
            where: { userId: req.user.userId },
            orderBy: { date: 'desc' },
        });

        res.status(200).json(transactions);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Erreur lors de la récupération des transactions" });
    }
};

export const createTransaction = async (req, res) => {
    const userId = req.user.userId;
    const { amount, type, description, categoryId, date, groupId, projectId, savingsAccountId } = req.body;

    if (!VALID_TYPES.includes(type)) {
        return res.status(400).json({ error: "Type de transaction invalide" });
    }

    try {
        const project = await resolveProjectId(userId, type, projectId);
        if (project.error) return res.status(400).json({ error: project.error });

        const group = await resolveGroupId(userId, groupId);
        if (group.error) return res.status(400).json({ error: group.error });

        const category = await resolveCategoryId(userId, categoryId);
        if (category.error) return res.status(400).json({ error: category.error });

        const savings = await resolveSavingsAccount(userId, type, savingsAccountId);
        if (savings.error) return res.status(400).json({ error: savings.error });

        const newTransaction = await prisma.transaction.create({
            data: {
                amount: parseFloat(amount),
                type,
                description,
                categoryId: category.categoryId,
                date: date ? new Date(date) : new Date(),
                userId,
                groupId: group.groupId,
                projectId: project.projectId,
                ...savings.data,
            },
        });

        res.status(201).json(newTransaction);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Erreur lors de la création de la transaction" });
    }
};

export const getTransactions = async (req, res) => {
    const userId = req.user.userId;
    const { month, year } = req.query;

    try {
        const whereClause = { userId };

        if (month && year) {
            whereClause.date = {
                gte: new Date(Date.UTC(year, month - 1, 1)),
                lt: new Date(Date.UTC(year, month, 1)),
            };
        }

        const transactions = await prisma.transaction.findMany({
            where: whereClause,
            orderBy: { date: 'desc' },
        });

        res.status(200).json(transactions);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Erreur lors de la récupération des transactions" });
    }
};

export const getTransactionById = async (req, res) => {
    const { id } = req.params;
    const userId = req.user.userId;

    try {
        const transaction = await prisma.transaction.findFirst({
            where: { id: parseInt(id), userId },
            include: {
                category: true,
                group: true,
                project: { select: { id: true, name: true } },
            },
        });

        if (!transaction) {
            return res.status(404).json({ error: "Transaction introuvable" });
        }

        res.status(200).json(transaction);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Erreur lors de la récupération de la transaction" });
    }
};

const TYPE_LABELS = {
    GAIN: "Revenu",
    DEPENSE: "Dépense",
    EPARGNE: "Épargne",
    DESEPARGNE: "Retrait d'épargne",
};

export const getTransactionTypes = (req, res) => {
    const types = VALID_TYPES.map((value) => ({
        value,
        label: TYPE_LABELS[value] ?? value,
    }));
    res.status(200).json(types);
};

export const updateTransaction = async (req, res) => {
    const id = parseInt(req.params.id);
    const userId = req.user.userId;
    const { amount, type, description, categoryId, date, groupId, projectId, savingsAccountId } = req.body;

    if (!VALID_TYPES.includes(type)) {
        return res.status(400).json({ error: "Type de transaction invalide" });
    }

    try {
        const existingTransaction = await prisma.transaction.findFirst({
            where: { id, userId },
        });

        if (!existingTransaction) {
            return res.status(404).json({ error: "Transaction introuvable ou non autorisée" });
        }

        const project = await resolveProjectId(userId, type, projectId);
        if (project.error) return res.status(400).json({ error: project.error });

        const group = await resolveGroupId(userId, groupId);
        if (group.error) return res.status(400).json({ error: group.error });

        let nextCategoryId = existingTransaction.categoryId;
        if (categoryId != null) {
            const category = await resolveCategoryId(userId, categoryId);
            if (category.error) return res.status(400).json({ error: category.error });
            nextCategoryId = category.categoryId;
        }

        const savings = await resolveSavingsAccount(userId, type, savingsAccountId);
        if (savings.error) return res.status(400).json({ error: savings.error });

        const updatedTransaction = await prisma.transaction.update({
            where: { id },
            data: {
                amount: parseFloat(amount),
                type,
                description,
                categoryId: nextCategoryId,
                date: date ? new Date(date) : undefined,
                groupId: group.groupId,
                projectId: project.projectId,
                ...savings.data,
            },
        });

        res.status(200).json(updatedTransaction);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Erreur lors de la modification" });
    }
};

export const deleteTransaction = async (req, res) => {
    const userId = req.user.userId;
    const id = parseInt(req.params.id);

    try {
        const deletedTransaction = await prisma.transaction.delete({
            where: { id, userId },
        });

        res.status(200).json(deletedTransaction);
    } catch (error) {
        if (error.code === "P2025") {
            return res.status(404).json({ error: "Transaction introuvable ou non autorisée" });
        }
        console.error(error);
        res.status(500).json({ error: "Erreur lors de la suppression" });
    }
};

export const search = async (req, res) => {
    const userId = req.user.userId;
    const searchQuery = req.params.search;

    if (!searchQuery) {
        return res.status(400).json({ error: "Le terme de recherche est manquant" });
    }

    try {
        const transactions = await prisma.transaction.findMany({
            where: {
                userId,
                description: { contains: searchQuery, mode: 'insensitive' },
            },
            orderBy: { date: 'desc' },
            include: { category: true, group: true },
        });

        res.status(200).json(transactions);
    } catch (error) {
        console.error("Erreur dans search:", error);
        res.status(500).json({ error: "Erreur lors de la recherche des transactions" });
    }
};

export const getMonthSavings = async (req, res) => {
    const userId = req.user.userId;
    const month = parseInt(req.query.month);
    const year = parseInt(req.query.year);

    if (!month || month < 1 || month > 12 || !year) {
        return res.status(400).json({ error: "Mois (1-12) et année requis" });
    }

    const start = new Date(Date.UTC(year, month - 1, 1));
    const end = new Date(Date.UTC(year, month, 1));

    try {
        const transactions = await fetchSavingsTransactions(userId, start, end);
        res.status(200).json({ year, month, ...summarizeSavings(transactions) });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Erreur lors du calcul de l'épargne du mois" });
    }
};

export const getYearSavings = async (req, res) => {
    const userId = req.user.userId;
    const year = parseInt(req.query.year) || new Date().getUTCFullYear();

    const start = new Date(Date.UTC(year, 0, 1));
    const end = new Date(Date.UTC(year + 1, 0, 1));

    try {
        const transactions = await fetchSavingsTransactions(userId, start, end);

        const byMonth = Array.from({ length: 12 }, () => []);
        for (const t of transactions) {
            byMonth[t.date.getUTCMonth()].push(t);
        }

        const months = byMonth.map((list, i) => ({
            month: i + 1,
            ...summarizeSavings(list),
        }));

        const total = round2(months.reduce((sum, m) => sum + m.net, 0));

        res.status(200).json({ year, months, total });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Erreur lors du calcul de l'épargne de l'année" });
    }
};

const findUserSavingsAccount = (userId, accountId) => {
    const id = Number(accountId);
    if (!Number.isInteger(id) || id <= 0) return null;

    return prisma.savingsAccount.findFirst({
        where: { id, userId },
        select: { id: true, iban: true, label: true },
    });
};

export const getTransactionForOneSavingAccountMonth = async (req, res) => {
    const userId = req.user.userId;
    const month = parseInt(req.query.month) || new Date().getUTCMonth() + 1;
    const year = parseInt(req.query.year) || new Date().getUTCFullYear();

    if (month < 1 || month > 12) {
        return res.status(400).json({ error: "Mois invalide (1-12)" });
    }

    const start = new Date(Date.UTC(year, month - 1, 1));
    const end = new Date(Date.UTC(year, month, 1));

    try {
        const account = await findUserSavingsAccount(userId, req.params.accountId);
        if (!account) {
            return res.status(404).json({ error: "Compte épargne introuvable" });
        }

        const transactions = await fetchSavingsTransactions(userId, start, end, account.iban);

        res.status(200).json({
            account,
            year,
            month,
            transactions,
            ...summarizeSavings(transactions),
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Erreur lors du calcul de l'épargne du mois pour ce compte" });
    }
};

export const getTransactionForOneSavingAccountYear = async (req, res) => {
    const userId = req.user.userId;
    const year = parseInt(req.query.year) || new Date().getUTCFullYear();

    const start = new Date(Date.UTC(year, 0, 1));
    const end = new Date(Date.UTC(year + 1, 0, 1));

    try {
        const account = await findUserSavingsAccount(userId, req.params.accountId);
        if (!account) {
            return res.status(404).json({ error: "Compte épargne introuvable" });
        }

        const transactions = await fetchSavingsTransactions(userId, start, end, account.iban);

        const byMonth = Array.from({ length: 12 }, () => []);
        for (const t of transactions) {
            byMonth[t.date.getUTCMonth()].push(t);
        }

        const months = byMonth.map((list, i) => ({
            month: i + 1,
            ...summarizeSavings(list),
        }));

        const total = round2(months.reduce((sum, m) => sum + m.net, 0));

        res.status(200).json({ account, year, months, total });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Erreur lors du calcul de l'épargne de l'année pour ce compte" });
    }
};

export const getTotalForOneSavingAccount = async (req, res) => {
    const userId = req.user.userId;

    try {
        const account = await findUserSavingsAccount(userId, req.params.accountId);
        if (!account) {
            return res.status(404).json({ error: "Compte épargne introuvable" });
        }

        const transactions = await fetchSavingsTransactions(userId, undefined, undefined, account.iban);

        res.status(200).json({ account, ...summarizeSavings(transactions) });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Erreur lors du calcul de l'épargne totale de ce compte" });
    }
};