import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { accountService } from '@/controller/accountService';
import { getErrorMessage } from '@/utils/errors';

const MIN_LENGTH = 8;

const PasswordField = ({ label, value, onChange, autoComplete, show, onToggleShow }) => (
    <div className="space-y-1">
        <label className="text-xs font-medium text-gray-700">{label}</label>
        <div className="relative">
            <input
                type={show ? 'text' : 'password'}
                required
                value={value}
                onChange={(e) => onChange(e.target.value)}
                autoComplete={autoComplete}
                className="w-full px-3 py-2 pr-10 text-sm border rounded-md outline-none focus:ring-2 focus:ring-primary"
            />
            <button
                type="button"
                onClick={onToggleShow}
                aria-label={show ? 'Masquer les mots de passe' : 'Afficher les mots de passe'}
                className="absolute inset-y-0 right-0 px-3 text-gray-400 hover:text-gray-600"
            >
                {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
        </div>
    </div>
);

const PasswordSettings = () => {
    const [current, setCurrent] = useState('');
    const [next, setNext] = useState('');
    const [confirm, setConfirm] = useState('');
    const [show, setShow] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        if (next.length < MIN_LENGTH) {
            return setError(`Le nouveau mot de passe doit faire au moins ${MIN_LENGTH} caractères`);
        }
        if (next !== confirm) {
            return setError("La confirmation ne correspond pas au nouveau mot de passe");
        }
        if (next === current) {
            return setError("Le nouveau mot de passe doit être différent de l'actuel");
        }

        setLoading(true);
        try {
            await accountService.changePassword(current, next);
            setCurrent('');
            setNext('');
            setConfirm('');
            setSuccess('Mot de passe modifié.');
        } catch (err) {
            setError(getErrorMessage(err, 'Impossible de modifier le mot de passe'));
        } finally {
            setLoading(false);
        }
    };

    const toggleShow = () => setShow((s) => !s);

    return (
        <form onSubmit={handleSubmit} className="space-y-3">
            <PasswordField label="Mot de passe actuel" value={current} onChange={setCurrent}
                autoComplete="current-password" show={show} onToggleShow={toggleShow} />
            <PasswordField label="Nouveau mot de passe" value={next} onChange={setNext}
                autoComplete="new-password" show={show} onToggleShow={toggleShow} />
            <PasswordField label="Confirmer le nouveau mot de passe" value={confirm} onChange={setConfirm}
                autoComplete="new-password" show={show} onToggleShow={toggleShow} />

            <p className="text-xs text-gray-400">{MIN_LENGTH} caractères minimum.</p>

            {error && <p className="text-xs text-red-500">{error}</p>}
            {success && <p className="text-xs text-emerald-600">{success}</p>}

            <Button type="submit" disabled={loading || !current || !next || !confirm} className="w-full py-2">
                {loading ? 'Modification...' : 'Modifier le mot de passe'}
            </Button>
        </form>
    );
};

export default PasswordSettings;