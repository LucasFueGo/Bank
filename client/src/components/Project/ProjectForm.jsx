import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { projectService } from '@/controller/projectService';
import { groupService } from '@/controller/groupService';

const inputClass =
    'w-full px-4 py-2 border rounded-md focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all';

const ProjectForm = ({ onSuccess, initialData = null }) => {
    const [name, setName] = useState('');
    const [targetAmount, setTargetAmount] = useState('');
    const [targetDate, setTargetDate] = useState('');
    const [groupId, setGroupId] = useState('');
    const [groups, setGroups] = useState([]);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const loadGroups = async () => {
            try {
                setGroups(await groupService.getAll());
            } catch (err) { console.error(err); }
        };
        loadGroups();
    }, []);

    useEffect(() => {
        if (initialData) {
            setName(initialData.name);
            setTargetAmount(initialData.targetAmount?.toString() ?? '');
            setTargetDate(initialData.targetDate ? initialData.targetDate.split('T')[0] : '');
            setGroupId(initialData.groupId?.toString() ?? '');
        }
    }, [initialData]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        // Le PUT remplace tous les champs : on envoie toujours les quatre
        const payload = {
            name,
            targetAmount: targetAmount === '' ? null : parseFloat(targetAmount),
            targetDate: targetDate || null,
            groupId: groupId ? parseInt(groupId) : null,
        };

        try {
            if (initialData) await projectService.update(initialData.id, payload);
            else await projectService.create(payload);
            if (onSuccess) onSuccess();
        } catch (err) {
            setError(err.response?.data?.error ?? err.error ?? "Erreur lors de l'enregistrement du projet");
        } finally {
            setLoading(false);
        }
    };

    const linkableGroups = groups.filter(
        (g) => g.isOwner && (!g.project || g.project.id === initialData?.id)
    ); 

    return (
        <div className="p-6">
            <h2 className="text-xl font-bold text-gray-900 text-center mb-4">
                {initialData ? 'Modifier le projet' : 'Nouveau projet'}
            </h2>

            {error && <p className="text-red-500 text-center mb-3 text-sm">{error}</p>}

            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1">
                    <label className="text-sm font-medium text-gray-700 ml-1">Nom</label>
                    <input
                        type="text" required className={inputClass}
                        value={name} onChange={(e) => setName(e.target.value)}
                        placeholder="Ex : Vacances 2027"
                    />
                </div>

                <div className="space-y-1">
                    <label className="text-sm font-medium text-gray-700 ml-1">Objectif (€, facultatif)</label>
                    <input
                        type="number" step="0.01" min="0" className={inputClass}
                        value={targetAmount} onChange={(e) => setTargetAmount(e.target.value)}
                        placeholder="Laisse vide pour un projet sans objectif"
                    />
                </div>

                <div className="space-y-1">
                    <label className="text-sm font-medium text-gray-700 ml-1">Échéance (facultatif)</label>
                    <input
                        type="date" className={`${inputClass} text-gray-700`}
                        value={targetDate} onChange={(e) => setTargetDate(e.target.value)}
                    />
                </div>

                <div className="space-y-1">
                    <label className="text-sm font-medium text-gray-700 ml-1">
                        Groupe de dépenses lié (facultatif)
                    </label>
                    <select
                        value={groupId} onChange={(e) => setGroupId(e.target.value)}
                        className={`${inputClass} bg-white`}
                    >
                        <option value="">Aucun groupe</option>
                        {linkableGroups.map((g) => (
                            <option key={g.id} value={g.id}>{g.name}</option>
                        ))}
                    </select>
                    <p className="text-xs text-gray-400 ml-1">
                        Permet d'afficher combien ce projet a coûté au total.
                    </p>
                </div>

                <Button type="submit" disabled={loading} className="w-full py-3 mt-2">
                    {loading ? 'Enregistrement...' : initialData ? 'Modifier' : 'Créer le projet'}
                </Button>
            </form>
        </div>
    );
};

export default ProjectForm;