import prisma from '../config/db.js';

// Catégorie par défaut de l'utilisateur (créée si elle n'existe pas)
export const getDefaultCategoryId = async (userId) => {
    const category = await prisma.category.upsert({
        where: { userId_name: { userId, name: "Autre" } },
        update: {},
        create: { userId, name: "Autre" },
    });
    return category.id;
};
