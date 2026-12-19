import { useState, useEffect } from 'react';
import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { savingsService } from '@/controller/savingsService';

// "BE72001696648016" -> "BE72 0016 9664 8016"
const formatIban = (iban) => iban.replace(/(.{4})/g, '$1 ').trim();

const SavingsAccountsSettings = () => {
    const [accounts, setAccounts] = useState([]);
    const [iban, setIban] = useState('');
    const [label, setLabel] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const loadAccounts = async () => {
        try {
            setAccounts(await savingsService.getAll());
        } catch (err) {
            console.error(err);
            setError("Impossible de charger les comptes épargne");
        }
    };

    useEffect(() => {
        loadAccounts();
    }, []);

    const handleAdd = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            await savingsService.add({ iban, label });
            setIban('');
            setLabel('');
            await loadAccounts();
        } catch (err) {
            setError(err.response?.data?.error ?? "Erreur lors de l'ajout du compte");
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id) => {
        setError('');
        try {
            await savingsService.remove(id);
            setAccounts((prev) => prev.filter((a) => a.id !== id));
        } catch (err) {
            setError(err.response?.data?.error ?? "Erreur lors de la suppression");
        }
    };

    return (
        <section className="space-y-3">
            <div>
                <h3 className="text-sm font-semibold text-gray-900">Comptes épargne</h3>
                <p className="text-xs text-gray-500">
                    Les virements vers ces comptes seront classés en épargne
                    et non en dépenses lors de l'import CSV.
                </p>
            </div>

            {accounts.length === 0 ? (
                <p className="text-sm text-gray-400">Aucun compte épargne enregistré.</p>
            ) : (
                <ul className="space-y-2">
                    {accounts.map((account) => (
                        <li
                            key={account.id}
                            className="flex items-center justify-between gap-2 p-2 border rounded-md bg-gray-50"
                        >
                            <div className="min-w-0">
                                {account.label && (
                                    <p className="text-sm font-medium text-gray-800 truncate">
                                        {account.label}
                                    </p>
                                )}
                                <p className="text-xs text-gray-500 font-mono">
                                    {formatIban(account.iban)}
                                </p>
                            </div>
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => handleDelete(account.id)}
                                aria-label="Supprimer ce compte"
                            >
                                <Trash2 className="h-4 w-4 text-red-600" />
                            </Button>
                        </li>
                    ))}
                </ul>
            )}

            <form onSubmit={handleAdd} className="space-y-2">
                <input
                    type="text"
                    required
                    value={iban}
                    onChange={(e) => setIban(e.target.value)}
                    placeholder="IBAN (ex : BE72 0016 9664 8016)"
                    className="w-full px-3 py-2 text-sm border rounded-md outline-none focus:ring-2 focus:ring-primary"
                />
                <input
                    type="text"
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    placeholder="Nom (facultatif)"
                    className="w-full px-3 py-2 text-sm border rounded-md outline-none focus:ring-2 focus:ring-primary"
                />
                {error && <p className="text-xs text-red-500">{error}</p>}
                <Button type="submit" disabled={loading || !iban.trim()} className="w-full py-2">
                    {loading ? 'Ajout...' : 'Ajouter le compte'}
                </Button>
            </form>
        </section>
    );
};

export default SavingsAccountsSettings;