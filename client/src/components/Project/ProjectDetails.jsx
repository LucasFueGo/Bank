import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Pencil } from 'lucide-react';
import Layout from '@/components/Layout/Layout';
import { Button } from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import ProgressRing from '@/components/Project/ProgressRing';
import ProjectForm from '@/components/Project/ProjectForm';
import { projectService } from '@/controller/projectService';
import { formatEUR, formatDate } from '@/utils/format';
import { getTypeStyle } from '@/utils/transactionStyles.js';

const Stat = ({ label, value, className = 'text-gray-900' }) => (
    <div>
        <p className="text-sm text-gray-500">{label}</p>
        <p className={`font-semibold ${className}`}>{value}</p>
    </div>
);

const ProjectDetails = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [project, setProject] = useState(null);
    const [error, setError] = useState('');
    const [showEdit, setShowEdit] = useState(false);
    const [confirmingDelete, setConfirmingDelete] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState('');

    const load = async () => {
        try {
            setProject(await projectService.getById(id));
        } catch (err) {
            setError("Projet introuvable.");
        }
    };

    useEffect(() => { load(); }, [id]);

    const handleDelete = async () => {
        setDeleting(true);
        setDeleteError('');
        try {
            await projectService.delete(id);
            navigate('/projects');
        } catch (err) {
            setDeleteError(err.error ?? "Impossible de supprimer le projet");
            setDeleting(false);
            setConfirmingDelete(false);
        }
    };

    if (error) return <Layout><div className="p-8 text-center text-red-500">{error}</div></Layout>;
    if (!project) return <Layout><div className="p-8 text-center">Chargement...</div></Layout>;

    const hasGoal = project.targetAmount != null;
    const reached = hasGoal && project.progress >= 100;

    return (
        <Layout>
            <div className="max-w-2xl mx-auto space-y-6">
                <div className="flex items-center justify-between">
                    <Button
                        variant="ghost"
                        className="flex items-center gap-2 text-gray-600 pl-0"
                        onClick={() => navigate('/projects')}
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Retour aux projets
                    </Button>
                    <Button variant="outline" className="flex items-center gap-2" onClick={() => setShowEdit(true)}>
                        <Pencil className="h-4 w-4" />
                        Modifier
                    </Button>
                </div>

                {/* En-tête : rond + totaux */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex items-center gap-6">
                    <ProgressRing
                        size={110} stroke={10}
                        progress={hasGoal ? project.progress : 100}
                        colorClass={reached ? 'text-emerald-500' : 'text-orange-500'}
                    >
                        {hasGoal ? `${project.progress}%` : '∞'}
                    </ProgressRing>
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">{project.name}</h1>
                        <p className="text-3xl font-bold text-orange-500 mt-1">{formatEUR(project.saved)}</p>
                        <p className="text-sm text-gray-500">
                            {hasGoal ? `sur ${formatEUR(project.targetAmount)}` : 'mis de côté (sans objectif)'}
                        </p>
                    </div>
                </div>

                {/* Infos détaillées */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 grid grid-cols-2 gap-4">
                    {hasGoal && <Stat label="Reste à épargner" value={formatEUR(project.remaining)} />}
                    {hasGoal && project.targetDate && (
                        <Stat label="Échéance" value={formatDate(project.targetDate)} />
                    )}
                    {hasGoal && !reached && project.monthlyNeeded != null && (
                        <Stat label="À mettre de côté par mois" value={formatEUR(project.monthlyNeeded)} />
                    )}
                    {project.spent != null && (
                        <div>
                            <p className="text-sm text-gray-500">Dépensé</p>
                            <p className="font-semibold text-red-500">{formatEUR(project.spent)}</p>
                            <Link to={`/groups/${project.group.id}`} className="text-xs text-blue-600 hover:underline">
                                Groupe « {project.group.name} »
                            </Link>
                        </div>
                    )}
                </div>

                {/* Transactions d'épargne du projet */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                    <h2 className="px-4 py-3 font-semibold text-gray-800 border-b border-gray-100">
                        Mouvements d'épargne
                    </h2>
                    {project.transactions.length === 0 ? (
                        <p className="p-6 text-center text-sm text-gray-400">
                            Aucune transaction rattachée à ce projet pour l'instant.
                        </p>
                    ) : (
                        <table className="w-full text-left">
                            <tbody className="divide-y divide-gray-100">
                                {project.transactions.map((t) => {
                                    const style = getTypeStyle(t.type);
                                    return (
                                        <tr key={t.id}>
                                            <td className="py-3 px-4">
                                                <p className="font-medium text-gray-800">{t.description}</p>
                                                <p className="text-xs text-gray-400">{formatDate(t.date)}</p>
                                            </td>
                                            <td className={`py-3 px-4 text-right font-bold whitespace-nowrap ${style.color}`}>
                                                {style.sign}{t.amount.toFixed(2)} €
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    )}
                </div>

                {/* Suppression */}
                <div>
                    {deleteError && <p className="text-sm text-red-500 mb-2">{deleteError}</p>}
                    {!confirmingDelete ? (
                        <Button
                            variant="outline"
                            className="text-red-600 border-red-200 hover:bg-red-50"
                            onClick={() => setConfirmingDelete(true)}
                        >
                            Supprimer le projet
                        </Button>
                    ) : (
                        <div className="bg-white border border-red-100 rounded-xl p-4 space-y-3 max-w-md">
                            <p className="text-sm text-gray-700">
                                Supprimer « {project.name} » ? Tes transactions et ton groupe lié sont conservés,
                                ils ne sont simplement plus rattachés à ce projet.
                            </p>
                            <div className="flex gap-2">
                                <Button variant="outline" className="flex-1" disabled={deleting}
                                    onClick={() => setConfirmingDelete(false)}>
                                    Annuler
                                </Button>
                                <Button variant="destructive" className="flex-1" disabled={deleting}
                                    onClick={handleDelete}>
                                    {deleting ? 'Suppression...' : 'Confirmer'}
                                </Button>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <Modal isOpen={showEdit} onClose={() => setShowEdit(false)} title="Modifier le projet">
                <ProjectForm
                    initialData={project}
                    onSuccess={() => { setShowEdit(false); load(); }}
                />
            </Modal>
        </Layout>
    );
};

export default ProjectDetails;