import { useState } from 'react';
import { UserPlus, X, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { getErrorMessage } from '@/utils/errors';

// members : [{ userId, name, isMe, isOwner, removable?, note? }]
// pending : [{ userId, name }]
const MembersPanel = ({
    members,
    pending = [],
    canManage,
    entityLabel = 'projet',
    sharedGroupName = null,
    onInvite,
    onRemove,
    onLeave,
}) => {
    const [name, setName] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [info, setInfo] = useState('');
    const [confirming, setConfirming] = useState(null);

    const me = members.find((m) => m.isMe);
    const sorted = [...members].sort((a, b) => Number(b.isOwner) - Number(a.isOwner));

    const run = async (action, fallback) => {
        setBusy(true);
        setError('');
        setInfo('');
        try {
            await action();
            return true;
        } catch (err) {
            setError(getErrorMessage(err, fallback));
            return false;
        } finally {
            setBusy(false);
            setConfirming(null);
        }
    };

    const handleInvite = async (e) => {
        e.preventDefault();
        const invitee = name.trim();
        if (!invitee) return;

        const ok = await run(() => onInvite(invitee), "Impossible d'envoyer l'invitation");
        if (ok) {
            setName('');
            setInfo(
                `Invitation envoyée à ${invitee}. Elle la verra dans ses notifications (cloche) à sa prochaine visite : pense à la prévenir.`
            );
        }
    };

    const ConfirmBox = ({ text, action, fallback, label }) => (
        <div className="mt-2 p-3 bg-red-50 rounded-lg space-y-2">
            <p className="text-sm text-gray-700">{text}</p>
            <div className="flex gap-2">
                <Button type="button" variant="outline" className="flex-1" disabled={busy}
                    onClick={() => setConfirming(null)}>
                    Annuler
                </Button>
                <Button type="button" variant="destructive" className="flex-1" disabled={busy}
                    onClick={() => run(action, fallback)}>
                    {busy ? '...' : label}
                </Button>
            </div>
        </div>
    );

    return (
        <div className="space-y-4">
            <ul className="divide-y divide-gray-100">
                {sorted.map((m) => (
                    <li key={m.userId} className="py-2">
                        <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                                <span className="font-medium text-gray-800">{m.name}</span>
                                {m.isMe && <span className="ml-1 text-xs text-gray-400">(toi)</span>}
                                {m.isOwner && (
                                    <span className="ml-2 px-2 py-0.5 text-xs rounded-full bg-orange-100 text-orange-700">
                                        Propriétaire
                                    </span>
                                )}
                                {m.note && <span className="ml-2 text-xs text-gray-400">{m.note}</span>}
                            </div>

                            {canManage && !m.isOwner && m.removable !== false && (
                                <Button type="button" variant="ghost" size="icon" disabled={busy}
                                    aria-label={`Retirer ${m.name}`}
                                    onClick={() => setConfirming(m.userId)}>
                                    <X className="h-4 w-4 text-gray-400" />
                                </Button>
                            )}
                        </div>

                        {confirming === m.userId && (
                            <ConfirmBox
                                text={`Retirer ${m.name} ? Ses transactions sont conservées mais détachées de ce ${entityLabel}.`}
                                action={() => onRemove(m.userId)}
                                fallback="Impossible de retirer ce membre"
                                label="Retirer"
                            />
                        )}
                    </li>
                ))}
            </ul>

            {/* Invitations envoyées, pas encore acceptées */}
            {canManage && pending.length > 0 && (
                <div>
                    <p className="text-xs font-medium text-gray-500 uppercase mb-1">En attente</p>
                    <ul className="space-y-1">
                        {pending.map((p) => (
                            <li key={p.userId} className="flex items-center justify-between text-sm">
                                <span className="text-gray-600">{p.name}</span>
                                <button type="button" disabled={busy}
                                    className="text-xs text-red-600 hover:underline"
                                    onClick={() => run(() => onRemove(p.userId), "Impossible d'annuler l'invitation")}>
                                    Annuler
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            {canManage && (
                <form onSubmit={handleInvite} className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">Inviter quelqu'un</label>
                    <div className="flex gap-2">
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Nom d'utilisateur exact"
                            className="flex-1 min-w-0 px-3 py-2 text-sm border rounded-md outline-none focus:ring-2 focus:ring-primary"
                        />
                        <Button type="submit" disabled={busy || !name.trim()} className="flex items-center gap-1">
                            <UserPlus className="h-4 w-4" />
                            Inviter
                        </Button>
                    </div>
                    {sharedGroupName && (
                        <p className="text-xs text-amber-700 bg-amber-50 rounded-md p-2">
                            Ce {entityLabel} est lié au groupe « {sharedGroupName} » : la personne invitée verra
                            aussi les montants des dépenses de ce groupe.
                        </p>
                    )}
                </form>
            )}

            {info && <p className="text-sm text-emerald-600">{info}</p>}
            {error && <p className="text-sm text-red-500">{error}</p>}

            {/* Quitter (membre non propriétaire) */}
            {!canManage && me && me.removable !== false && (
                confirming === 'leave' ? (
                    <ConfirmBox
                        text={`Quitter ce ${entityLabel} ? Tes transactions sont conservées mais détachées.${
                            sharedGroupName ? ` Tu perdras aussi l'accès au groupe « ${sharedGroupName} ».` : ''
                        }`}
                        action={onLeave}
                        fallback="Impossible de quitter"
                        label="Quitter"
                    />
                ) : (
                    <Button type="button" variant="outline" disabled={busy}
                        className="flex items-center gap-2 text-red-600 border-red-200 hover:bg-red-50"
                        onClick={() => setConfirming('leave')}>
                        <LogOut className="h-4 w-4" />
                        Quitter le {entityLabel}
                    </Button>
                )
            )}
        </div>
    );
};

export default MembersPanel;