import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Layout from '@/components/Layout/Layout';
import { Button } from '@/components/ui/Button';
import { transactionService } from '@/controller/transactionService';

const TYPE_STYLES = {
    GAIN:       { bg: 'bg-emerald-500', sign: '+ ',  label: 'Gain' },
    DEPENSE:    { bg: 'bg-red-500',     sign: '- ',  label: 'Dépense' },
    EPARGNE:    { bg: 'bg-blue-500',  sign: '',    label: 'Épargne' },
    DESEPARGNE: { bg: 'bg-purple-500',  sign: '',    label: "Retrait d'épargne" },
};

const TransactionDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [transaction, setTransaction] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [confirmingDelete, setConfirmingDelete] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState('');

    useEffect(() => {
        const fetchTransaction = async () => {
            try {
                const data = await transactionService.getById(id);
                setTransaction(data);
            } catch (err) {
                setError("Transaction introuvable.");
            } finally {
                setLoading(false);
            }
        };
        fetchTransaction();
    }, [id]);

    if (loading) return <Layout><div className="p-8 text-center">Chargement...</div></Layout>;
    if (error) return <Layout><div className="p-8 text-center text-red-500">{error}</div></Layout>;
    if (!transaction) return null;

    const style = TYPE_STYLES[transaction.type] ?? { bg: 'bg-gray-500', sign: '', label: transaction.type };


    const handleDelete = async () => {
        setDeleting(true);
        setDeleteError('');
        try {
            await transactionService.delete(id);
            navigate(-1);
        } catch (err) {
            setDeleteError(err.response?.data?.error ?? "Erreur lors de la suppression");
            setDeleting(false);
            setConfirmingDelete(false);
        }
    };

    return (
        <Layout>
            <div className="max-w-2xl mx-auto">
                <div className="flex items-center gap-4 mb-6">
                    <Button variant="outline" onClick={() => navigate(-1)}>
                        ← Retour
                    </Button>
                    <h1 className="text-2xl font-bold text-gray-800">Détails de la transaction</h1>
                </div>

                {/* Carte des détails */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                    <div className={`p-6 text-center text-white ${style.bg}`}>
                        <h2 className="text-3xl font-bold">
                            {style.sign}{transaction.amount.toFixed(2)} €
                        </h2>
                        <p className="opacity-80 mt-1 uppercase tracking-wider text-sm">
                            {style.label}
                        </p>
                    </div>

                    <div className="p-6 space-y-4">
                        <div className="grid grid-cols-2 gap-y-4 border-b border-gray-50 pb-4">
                            <div>
                                <p className="text-sm text-gray-500">Date</p>
                                <p className="font-medium text-gray-900">
                                    {new Date(transaction.date).toLocaleDateString('fr-FR', {
                                        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
                                    })}
                                </p>
                            </div>
                            <div>
                                <p className="text-sm text-gray-500">Catégorie</p>
                                <p className="font-medium text-gray-900 capitalize">
                                    {transaction.category?.name || 'Inconnue'}
                                </p>
                            </div>
                        </div>

                        <div className="border-b border-gray-50 pb-4">
                            <p className="text-sm text-gray-500 mb-1">Description</p>
                            <p className="text-gray-900 font-medium">{transaction.description}</p>
                        </div>

                        {transaction.group && (
                            <div>
                                <p className="text-sm text-gray-500 mb-1">Groupe associé</p>
                                <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-50 text-blue-700">
                                    {transaction.group.name}
                                </span>
                            </div>
                        )}

                        {/* DELETE BUTTON */}
                        <div className="pt-4 border-t border-gray-100">
                            {deleteError && <p className="text-sm text-red-500 mb-2">{deleteError}</p>}

                            {!confirmingDelete ? (
                                <Button
                                    variant="outline"
                                    className="w-full text-red-600 border-red-200 hover:bg-red-50"
                                    onClick={() => setConfirmingDelete(true)}
                                >
                                    Supprimer la transaction
                                </Button>
                            ) : (
                                <div className="space-y-2">
                                    <p className="text-sm text-gray-600 text-center">
                                        Cette action est définitive. Supprimer cette transaction ?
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
                    </div>
                </div>
            </div>
        </Layout>
    );
};

export default TransactionDetail;