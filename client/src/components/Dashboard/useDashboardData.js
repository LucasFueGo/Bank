import { useEffect, useState } from 'react';
import { transactionService } from '@/controller/transactionService';
import { savingsService } from '@/controller/savingsService';
import { statsService } from '@/controller/statsService';
import { projectService } from '@/controller/projectService';
import { getErrorMessage } from '@/utils/errors';

// Les 12 derniers mois, mois en cours compris
const buildMonths = (transactions) => {
    const now = new Date();
    const months = Array.from({ length: 12 }, (_, i) => {
        const d = new Date(Date.UTC(now.getFullYear(), now.getMonth() - 11 + i, 1));
        return {
            key: d.toISOString().slice(0, 7),
            label: d.toLocaleDateString('fr-BE', { month: 'short', timeZone: 'UTC' }),
            month: d.getUTCMonth() + 1,
            year: d.getUTCFullYear(),
            income: 0, expense: 0, saving: 0,
        };
    });
    const byKey = new Map(months.map((m) => [m.key, m]));

    for (const t of transactions) {
        const m = byKey.get(t.date.slice(0, 7));
        if (!m) continue;
        if (t.type === 'GAIN') m.income += t.amount;
        if (t.type === 'DEPENSE') m.expense += t.amount;
        if (t.type === 'EPARGNE') m.saving += t.amount;
        if (t.type === 'DESEPARGNE') m.saving -= t.amount;
    }
    return months;
};

export const useDashboardData = () => {
    const [data, setData] = useState(null);
    const [error, setError] = useState(null);

    useEffect(() => {
        const load = async () => {
            const now = new Date();
            try {
                const [transactions, accounts, categories, projects] = await Promise.all([
                    transactionService.getAll(),
                    savingsService.getAll(),
                    statsService.getCategoriesStats(now.getMonth() + 1, now.getFullYear()),
                    projectService.getAll(),
                ]);
                const totals = await Promise.all(
                    accounts.map((a) => transactionService.getSavingsAccountTotal(a.id))
                );

                const totalSaved = transactions.reduce((sum, t) => {
                    if (t.type === 'EPARGNE') return sum + t.amount;
                    if (t.type === 'DESEPARGNE') return sum - t.amount;
                    return sum;
                }, 0);

                setData({
                    months: buildMonths(transactions),
                    recent: transactions.slice(0, 5),
                    accounts: totals.map((t) => ({ ...t.account, net: t.net })),
                    totalSaved,
                    categories,
                    projects,
                });
            } catch (err) {
                setError(getErrorMessage(err, "Impossible de charger le tableau de bord. Recharge la page."));
            }
        };
        load();
    }, []);

    return { data, error };
};