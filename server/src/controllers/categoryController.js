import prisma from '../config/db.js';

export const createCategory = async (req, res) => {
    const userId = req.user.userId;
    const { name } = req.body;

    try {
        const category = await prisma.category.create({
            data: { name, userId }
        });
        res.status(201).json(category);
    } catch (error) {
        if (error.code === 'P2002') {
            return res.status(409).json({ error: "Cette catégorie existe déjà" });
        }
        console.error(error);
        res.status(500).json({ error: "Erreur création catégorie" });
    }
};

export const getCategories = async (req, res) => {
    const userId = req.user.userId;

    try {
        const categories = await prisma.category.findMany({
            where: { userId },
            orderBy: { name: 'asc' },
        });

        res.json(categories);
    } catch (error) {
        res.status(500).json({ error: "Erreur récupération catégories" });
    }
};

export const getCategoryById = async (req, res) => {
    const { id } = req.params;
    const userId = req.user.userId;

    try {
        const category = await prisma.category.findFirst({
            where: { id: parseInt(id), userId },
        });

        if (!category) return res.status(404).json({ error: "Catégorie introuvable" });
        res.json(category);
    } catch (error) {
        res.status(500).json({ error: "Erreur serveur" });
    }
};