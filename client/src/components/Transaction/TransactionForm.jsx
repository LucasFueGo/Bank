import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { transactionService } from '@/controller/transactionService';
import { groupService } from '@/controller/groupService';
import { categoryService } from '@/controller/categoryService';
import { projectService } from '@/controller/projectService';
import { savingsService } from '@/controller/savingsService';
import { SAVINGS_TYPES, TYPE_OPTIONS } from '@/utils/transactionStyles.js';

const inputClass =
    'w-full px-4 py-2 border rounded-md focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all';

const TransactionForm = ({ onSuccess, initialData = null }) => {
    const [amount, setAmount] = useState('');
    const [type, setType] = useState('DEPENSE');
    const [description, setDescription] = useState('');
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [groupId, setGroupId] = useState('');
    const [groups, setGroups] = useState([]);
    const [projectId, setProjectId] = useState('');
    const [projects, setProjects] = useState([]);
    const [categoryId, setCategoryId] = useState('');
    const [categories, setCategories] = useState([]);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [accounts, setAccounts] = useState([]);
    const [accountChoice, setAccountChoice] = useState(null);

    const isSavings = SAVINGS_TYPES.includes(type);

    useEffect(() => {
        const loadGroups = async () => {
            try {
                setGroups(await groupService.getAll());
            } catch (err) { console.error(err); }
        };
        loadGroups();
    }, []);

    useEffect(() => {
        const loadProjects = async () => {
            try {
                setProjects(await projectService.getAll());
            } catch (err) { console.error(err); }
        };
        loadProjects();
    }, []);

    useEffect(() => {
        const loadCategories = async () => {
            try {
                const data = await categoryService.getAll();
                setCategories(data);
                if (!initialData && data.length > 0) {
                    setCategoryId(data[0].id.toString());
                }
            } catch (err) { console.error(err); }
        };
        loadCategories();
    }, []);

    // Pré-remplissage en cas de modification
    useEffect(() => {
        if (initialData) {
            setAmount(initialData.amount.toString());
            setType(initialData.type);
            setDescription(initialData.description);
            setDate(new Date(initialData.date).toISOString().split('T')[0]);
            setGroupId(initialData.groupId ? initialData.groupId.toString() : '');
            setProjectId(initialData.projectId ? initialData.projectId.toString() : '');
            setCategoryId(initialData.categoryId ? initialData.categoryId.toString() : '');
        }
    }, [initialData]);

    useEffect(() => {
        savingsService.getAll().then(setAccounts).catch(console.error);
    }, []);
    const currentAccount = accounts.find((a) => a.iban === initialData?.counterpartyAccount);
    const accountId = accountChoice ?? currentAccount?.id?.toString() ?? '';

    const handleTypeChange = (e) => {
        const newType = e.target.value;
        setType(newType);
        // Un projet n'a de sens que pour l'épargne
        if (!SAVINGS_TYPES.includes(newType)) setProjectId('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        const payload = {
            amount: parseFloat(amount),
            type,
            categoryId: parseInt(categoryId),
            date: new Date(date).toISOString(),
            description,
            groupId: groupId ? parseInt(groupId) : null,
            projectId: isSavings && projectId ? parseInt(projectId) : null,
        };

        if (isSavings && accountChoice !== null) {
            payload.savingsAccountId = accountChoice ? parseInt(accountChoice) : null;
        }

        try {
            if (initialData) {
                await transactionService.update(initialData.id, payload);
            } else {
                await transactionService.create(payload);
            }
            if (onSuccess) onSuccess();
        } catch (err) {
            setError(
                err.response?.data?.error ??
                (initialData
                    ? "Erreur lors de l'update de la transaction"
                    : "Erreur lors de l'ajout de la transaction")
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="w-full bg-white p-6 rounded-2xl">
            <div className="text-center mb-6">
                <h1 className="text-2xl font-bold text-gray-900">
                    {initialData ? 'Modifier la Transaction' : 'Nouvelle Transaction'}
                </h1>
            </div>

            {error && <p className="text-red-500 text-center mb-4 text-sm">{error}</p>}

            <form onSubmit={handleSubmit} className="space-y-4">

                {/* CHAMP MONTANT */}
                <div className="space-y-1">
                    <label className="text-sm font-medium text-gray-700 ml-1">Montant (€)</label>
                    <input
                        type="number" step="0.01" required className={inputClass}
                        value={amount} onChange={(e) => setAmount(e.target.value)}
                        placeholder="0.00"
                    />
                </div>

                {/* CHAMP DATE */}
                <div className="space-y-1">
                    <label className="text-sm font-medium text-gray-700 ml-1">Date</label>
                    <input
                        type="date" required className={`${inputClass} text-gray-700`}
                        value={date} onChange={(e) => setDate(e.target.value)}
                    />
                </div>

                {/* CHAMP TYPE */}
                <div className="space-y-1">
                    <label className="text-sm font-medium text-gray-700 ml-1">Type</label>
                    <select
                        value={type} onChange={handleTypeChange}
                        className={`${inputClass} bg-white`}
                    >
                        {TYPE_OPTIONS.map((t) => (
                            <option key={t.value} value={t.value}>{t.label}</option>
                        ))}
                    </select>
                </div>

                {/* CHAMP COMPTE EPARGNE (épargne uniquement) */}
                {isSavings && (
                    <div className="space-y-1">
                        <label className="text-sm font-medium text-gray-700 ml-1">Compte épargne</label>
                        <select
                            value={accountId}
                            onChange={(e) => setAccountChoice(e.target.value)}
                            className={`${inputClass} bg-white`}
                        >
                            <option value="">Aucun compte</option>
                            {accounts.map((a) => (
                                <option key={a.id} value={a.id}>{a.label || a.iban}</option>
                            ))}
                        </select>
                    </div>
                )}

                {/* CHAMP PROJET (épargne uniquement) */}
                {isSavings && (
                    <div className="space-y-1">
                        <label className="text-sm font-medium text-gray-700 ml-1">Projet (Optionnel)</label>
                        <select
                            value={projectId} onChange={(e) => setProjectId(e.target.value)}
                            className={`${inputClass} bg-white`}
                        >
                            <option value="">Aucun projet</option>
                            {projects.map((p) => (
                                <option key={p.id} value={p.id}>{p.name}</option>
                            ))}
                        </select>
                        {projects.length === 0 && (
                            <p className="text-xs text-gray-400 ml-1">
                                Tu n'as pas encore de projet. Tu peux en créer depuis la page Projets.
                            </p>
                        )}
                    </div>
                )}

                {/* CHAMP CATEGORY */}
                <div className="space-y-1">
                    <label className="text-sm font-medium text-gray-700 ml-1">Catégorie</label>
                    <select
                        value={categoryId} onChange={(e) => setCategoryId(e.target.value)}
                        required className={`${inputClass} bg-white`}
                    >
                        {categories.length === 0 && <option value="">Chargement...</option>}
                        {categories.map((cat) => (
                            <option key={cat.id} value={cat.id}>{cat.name}</option>
                        ))}
                    </select>
                </div>

                {/* CHAMP GROUP */}
                <div className="space-y-1">
                    <label className="text-sm font-medium text-gray-700 ml-1">Groupe (Optionnel)</label>
                    <select
                        value={groupId} onChange={(e) => setGroupId(e.target.value)}
                        className={`${inputClass} bg-white`}
                    >
                        <option value="">Aucun groupe</option>
                        {groups.map((g) => (
                            <option key={g.id} value={g.id}>{g.name}</option>
                        ))}
                    </select>
                </div>

                {/* CHAMP DESCRIPTION */}
                <div className="space-y-1">
                    <label className="text-sm font-medium text-gray-700 ml-1">Description</label>
                    <input
                        type="text" required className={inputClass}
                        value={description} onChange={(e) => setDescription(e.target.value)}
                        placeholder="Ex: Courses, Salaire..."
                    />
                </div>

                <Button type="submit" disabled={loading} className="w-full py-3 mt-4 text-lg">
                    {loading ? 'Enregistrement...' : initialData ? 'Modifier' : 'Ajouter'}
                </Button>
            </form>
        </div>
    );
};

export default TransactionForm;