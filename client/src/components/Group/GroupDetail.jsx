import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import Layout from '@/components/Layout/Layout';
import { groupService } from '@/controller/groupService';
import { Button } from '@/components/ui/Button';
import MembersPanel from '@/components/Members/MembersPanel';
import { ArrowLeft, PieChart } from 'lucide-react';
import { getTypeStyle } from '@/utils/transactionStyles';
import { formatEUR, formatDate } from '@/utils/format';
import { getErrorMessage } from '@/utils/errors';

const GroupDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [group, setGroup] = useState(null);
    const [error, setError] = useState('');
    const [confirmingDelete, setConfirmingDelete] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState('');

    const load = async () => {
        try {
            setGroup(await groupService.getById(id));
        } catch (err) {
            setError("Groupe introuvable ou accès retiré.");
        }
    };

    useEffect(() => { load(); }, [id]);

    const handleDelete = async () => {
        setDeleting(true);
        setDeleteError('');
        try {
            await groupService.delete(id);
            navigate('/groups');
        } catch (err) {
            setDeleteError(getErrorMessage(err, "Impossible de supprimer le groupe"));
            setDeleting(false);
            setConfirmingDelete(false);
        }
    };

    if (error) return <Layout><div className="p-8 text-center text-red-500">{error}</div></Layout>;
    if (!group) return <Layout><div className="p-8 text-center">Chargement...</div></Layout>;

    const shared = group.memberCount > 1;
    const meId = group.contributors.find((c) => c.isMe)?.userId;

    const members = group.members.map((m) => ({
        userId: m.userId,
        name: m.name,
        isMe: m.userId === meId,
        isOwner: m.role === 'owner',
        // L'accès via le projet se retire depuis le projet, pas ici
        removable: m.role === 'member',
        note: m.role === 'project' ? `via le projet « ${group.project?.name} »` : null,
    }));

    // description vaut null pour les transactions des autres membres (infos privées)
    const transactionTitle = (t) =>
        t.description ?? (t.type === 'GAIN' ? `Gain de ${t.userName}` : `Dépense de ${t.userName}`);

    return (
        <Layout>
            <div className="max-w-2xl mx-auto space-y-6">
                {/* Retour */}
                <div>
                    <Button
                        variant="ghost"
                        className="flex items-center gap-2 text-gray-600 hover:text-gray-900 pl-0"
                        onClick={() => navigate('/groups')}
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Retour aux groupes
                    </Button>
                </div>

                {/* Titre + stats */}
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-bold">{group.name}</h1>
                        {!group.isOwner && (
                            <p className="text-xs text-gray-400">Groupe de {group.owner.name}</p>
                        )}
                        {group.project && (
                            <Link to={`/projects/${group.project.id}`} className="text-xs text-blue-600 hover:underline">
                                Lié au projet « {group.project.name} »
                            </Link>
                        )}
                        <p className="text-2xl font-bold text-red-500 mt-1">{formatEUR(group.total)}</p>
                        <p className="text-sm text-gray-500">dépensés</p>
                    </div>

                    <Button
                        onClick={() => navigate(`/groups/${id}/stats`)}
                        variant="outline"
                        className="flex items-center gap-2"
                    >
                        <PieChart className="h-4 w-4" />
                        Statistiques
                    </Button>
                </div>

                {/* Qui a dépensé combien */}
                {shared && (
                    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 space-y-3">
                        <h2 className="font-semibold text-gray-800">Répartition des dépenses</h2>
                        {group.contributors.map((c) => (
                            <div key={c.userId}>
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-700">
                                        {c.name}{c.isMe && <span className="text-gray-400"> (toi)</span>}
                                    </span>
                                    <span className="font-semibold text-gray-900">
                                        {formatEUR(c.amount)}
                                        {c.percent != null && <span className="text-gray-400 font-normal"> · {c.percent}%</span>}
                                    </span>
                                </div>
                                <div className="mt-1 h-2 rounded-full bg-gray-100 overflow-hidden">
                                    <div
                                        className={`h-full rounded-full ${c.isMe ? 'bg-red-500' : 'bg-red-300'}`}
                                        style={{ width: `${Math.max(c.percent ?? 0, 0)}%` }}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* Transactions */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                    <table className="w-full text-left">
                        <thead className="bg-gray-50 text-gray-600 text-sm uppercase">
                            <tr>
                                <th className="py-3 px-4">Description</th>
                                <th className="py-3 px-4 text-right">Montant</th>
                            </tr>
                        </thead>
                        <tbody>
                            {group.transactions.length === 0 && (
                                <tr>
                                    <td colSpan={2} className="p-6 text-center text-sm text-gray-400">
                                        Aucune transaction dans ce groupe pour l'instant.
                                    </td>
                                </tr>
                            )}
                            {group.transactions.map((t) => {
                                const style = getTypeStyle(t.type);
                                return (
                                    <tr key={t.id} className="border-t border-gray-100">
                                        <td className="py-3 px-4">
                                            <p className="font-medium text-gray-800">{transactionTitle(t)}</p>
                                            <p className="text-xs text-gray-400">
                                                {formatDate(t.date)}
                                                {shared && ` · ${t.isMine ? 'Toi' : t.userName}`}
                                            </p>
                                        </td>
                                        <td className={`py-3 px-4 text-right font-bold whitespace-nowrap ${style.color}`}>
                                            {style.sign}{t.amount.toFixed(2)} €
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                {/* Participants */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 space-y-3">
                    <h2 className="font-semibold text-gray-800">Participants</h2>
                    <MembersPanel
                        entityLabel="groupe"
                        canManage={group.isOwner}
                        members={members}
                        pending={group.pendingInvitations ?? []}
                        onInvite={async (name) => { await groupService.invite(id, name); await load(); }}
                        onRemove={async (userId) => { await groupService.removeMember(id, userId); await load(); }}
                        onLeave={async () => { await groupService.removeMember(id, meId); navigate('/groups'); }}
                    />
                </div>

                {/* Suppression (propriétaire uniquement) */}
                {group.isOwner && (
                    <div>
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
                                    seront conservées mais ne seront plus associées à un groupe
                                    {shared && ", et les autres participants perdront l'accès au groupe"}.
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
                )}
            </div>
        </Layout>
    );
};

export default GroupDetail;