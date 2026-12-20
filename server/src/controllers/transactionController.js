import prisma from '../config/db.js';
import { TransactionType } from "@prisma/client";

export const getAllTransactions = async (req, res) => {
    try {
        const transactions = await prisma.transaction.findMany({
            where: {
                userId: req.user.userId
            },
            orderBy: {
                date: 'desc'
            }
        });

        res.status(200).json(transactions);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Erreur lors de la récupération des transactions" });
    }
};

export const createTransaction = async (req, res) => {
    const userId = req.user.userId;
    const { amount, type, description, categoryId, date, groupId} = req.body;
    try {
        const newTransaction = await prisma.transaction.create({
            data: {
                amount: parseFloat(amount),
                type: type,
                description: description,
                categoryId: categoryId || 1,
                date: date ? new Date(date) : new Date(),
                userId: userId,
                groupId: groupId ? parseInt(groupId) : null,
            }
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
        let whereClause = { userId };

        if (month && year) {
            const startDate = new Date(year, month - 1, 1);
            const endDate = new Date(year, month, 0, 23, 59, 59);

            whereClause.date = {
                gte: startDate,
                lte: endDate
            };
        }

        const transactions = await prisma.transaction.findMany({
            where: whereClause,
            orderBy: {
                date: 'desc'
            }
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
            where: { 
                id: parseInt(id), 
                userId: userId 
            },
            include: {
                category: true,
                group: true
            }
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
    const types = Object.values(TransactionType).map((value) => ({
        value,
        label: TYPE_LABELS[value] ?? value,
    }));
    res.status(200).json(types);
};

export const updateTransaction = async (req, res) => {
    const { id } = req.params;
    const userId = req.user.userId;
    
    const { amount, type, description, categoryId, date, groupId, projectId } = req.body;

    try {
        if (!existingTransaction) {
            return res.status(404).json({ error: "Transaction introuvable ou non autorisée" });
        }

        let validProjectId = null;
        if (projectId && ["EPARGNE", "DESEPARGNE"].includes(existingTransaction.type)) {
            const project = await prisma.project.findFirst({
                where: { id: parseInt(projectId), userId },
            });
            if (!project) return res.status(400).json({ error: "Projet introuvable" });
            validProjectId = project.id;
        }

        const updatedTransaction = await prisma.transaction.update({
            where: {
                userId,
                id: parseInt(id)
            },
            data: {
                amount: parseFloat(amount),
                type,
                description,
                categoryId: parseInt(categoryId), 
                date: date ? new Date(date) : undefined,
                groupId: groupId ? parseInt(groupId) : null,
                projectId: validProjectId,
            }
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

export const search = async(req, res) => {
    const userId = req.user.userId;
    const searchQuery = req.params.search;

    if (!searchQuery) {
        return res.status(400).json({ error: "Le terme de recherche est manquant" });
    }

    try {
        const transactions = await prisma.transaction.findMany({
            where: {
                userId: userId,
                OR: [
                    {
                        description: {
                            contains: searchQuery,
                            mode: 'insensitive'
                        }
                    }
                ]
            },
            orderBy: {
                date: 'desc'
            },
            include: {
                category: true,
                group: true
            }
        });

        res.status(200).json(transactions);

    } catch (error) {
        console.error("Erreur dans search:", error);
        res.status(500).json({ error: "Erreur lors de la recherche des transactions" });
    }
}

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

        // Regroupement par mois (0 à 11)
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

const existingTransaction = (userId, id) => 
    prisma.transaction.findFirst({
            where: {
                id: parseInt(id),
                userId
            }
        });

const round2 = (n) => Math.round(n * 100) / 100;

const fetchSavingsTransactions = (userId, start, end) =>
    prisma.transaction.findMany({
        where: {
            userId,
            type: { in: ["EPARGNE", "DESEPARGNE"] },
            date: { gte: start, lt: end },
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