import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Layout from '@/components/Layout/Layout';
import { groupService } from '@/controller/groupService';
import { Button } from '@/components/ui/Button';
import { ArrowLeft, PieChart } from 'lucide-react'
import { getTypeStyle } from '@/utils/transactionStyles.js';

const GroupDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [group, setGroup] = useState(null);
    const [confirmingDelete, setConfirmingDelete] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState('');

    useEffect(() => {
        const load = async () => {
            const data = await groupService.getById(id);
            setGroup(data);
        };
        load();
    }, [id]);

    const handleDelete = async () => {
        setDeleting(true);
        setDeleteError('');
        try {
            await groupService.delete(id);
            navigate('/groups');
        } catch (err) {
            setDeleteError(err.error ?? "Impossible de supprimer le groupe");
            setDeleting(false);
            setConfirmingDelete(false);
        }
    };

    if (!group) return <Layout>Chargement...</Layout>;

    return (
        <Layout>
             {/* Back Button */}
            <div className="mb-6">
                <Button 
                    variant="ghost" 
                    className="flex items-center gap-2 text-gray-600 hover:text-gray-900 pl-0"
                    onClick={() => navigate('/groups')}
                >
                    <ArrowLeft className="h-4 w-4" />
                    Retour aux groupes
                </Button>
            </div>

            {/* BOUTON STATS */}
            <Button 
                onClick={() => navigate(`/groups/${id}/stats`)}
                variant="outline"
                className="flex items-center gap-2"
            >
                <PieChart className="h-4 w-4" />
                Statistiques
            </Button>


            {/* BOUTON DELETE */}
            <div className="mt-6">
                {deleteError && <p className="text-sm text-red-500 mb-2">{deleteError}</p>}

                {!confirmingDelete ? (
                    <Button
                        variant="outline"
                        className="text-red-600 border-red-200 hover:bg-red-50"
                        onClick={() => setConfirmingDelete(true)}
                    >
                        Supprimer le groupe
                    </Button>
                ) : (
                    <div className="bg-white border border-red-100 rounded-xl p-4 space-y-3 max-w-md">
                        <p className="text-sm text-gray-700">
                            Supprimer le groupe « {group.name} » ? Ses {group.transactions.length} transaction(s)
                            seront conservées mais ne seront plus associées à un groupe.
                        </p>
                        <div className="flex gap-2">
                            <Button
                                variant="outline"
                                className="flex-1"
                                onClick={() => setConfirmingDelete(false)}
                                disabled={deleting}
                            >
                                Annuler
                            </Button>
                            <Button
                                variant="destructive"
                                className="flex-1"
                                onClick={handleDelete}
                                disabled={deleting}
                            >
                                {deleting ? 'Suppression...' : 'Confirmer'}
                            </Button>
                        </div>
                    </div>
                )}
            </div>

            <div className="flex items-center gap-4 mb-6">
                <h1 className="text-3xl font-bold">{group.name}</h1>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <table className="w-full text-left">
                    <thead className="bg-gray-50 text-gray-600 text-sm uppercase">
                        <tr>
                            <th className="py-3 px-4">Description</th>
                            <th className="py-3 px-4 text-right">Montant</th>
                        </tr>
                    </thead>
                    <tbody>
                        {group.transactions.map(t => {
                            const style = getTypeStyle(t.type);
                            return (
                                <tr key={t.id} className="border-t border-gray-100">
                                    <td className="py-3 px-4">{t.description}</td>
                                    <td className={`py-3 px-4 text-right font-bold whitespace-nowrap ${style.color}`}>
                                        {style.sign}{t.amount.toFixed(2)} €
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </Layout>
    );
};
export default GroupDetail;