import prisma from '../config/db.js';

export const accessWhere = (userId) => ({
    OR: [
        { userId },
        { members: { some: { userId, status: 'ACCEPTED' } } },
    ],
});

export const groupAccessWhere = (userId) => ({
    OR: [
        { userId },
        { members: { some: { userId, status: 'ACCEPTED' } } },
        { project: { userId } },
        { project: { members: { some: { userId, status: 'ACCEPTED' } } } },
    ],
});

export const detachOrphanedGroupTransactions = async (groupId) => {
    if (!groupId) return;

    const accepted = { where: { status: 'ACCEPTED' }, select: { userId: true } };
    const group = await prisma.group.findUnique({
        where: { id: groupId },
        select: {
            userId: true,
            members: accepted,
            project: { select: { userId: true, members: accepted } },
        },
    });
    if (!group) return;

    const allowed = new Set([group.userId, ...group.members.map((m) => m.userId)]);
    if (group.project) {
        allowed.add(group.project.userId);
        group.project.members.forEach((m) => allowed.add(m.userId));
    }

    await prisma.transaction.updateMany({
        where: { groupId, userId: { notIn: [...allowed] } },
        data: { groupId: null },
    });
};