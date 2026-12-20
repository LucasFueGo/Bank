import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { projectService } from '@/controller/projectService';
import { groupService } from '@/controller/groupService';
import { getErrorMessage } from '@/utils/errors';

const SERVICES = { project: projectService, group: groupService };
const POLL_MS = 60_000;

const normalize = (kind, list) =>
    list.map((i) => ({
        key: `${kind}-${i.id}`,
        kind,
        id: i.id,
        targetId: kind === 'project' ? i.projectId : i.groupId,
        title: kind === 'project' ? i.projectName : i.groupName,
        invitedBy: i.invitedBy,
        sharesGroup: kind === 'project' && i.sharesGroup,
    }));

const NotificationsBell = () => {
    const navigate = useNavigate();
    const ref = useRef(null);
    const [invitations, setInvitations] = useState([]);
    const [open, setOpen] = useState(false);
    const [busyKey, setBusyKey] = useState(null);
    const [error, setError] = useState('');

    const load = useCallback(async () => {
        const [p, g] = await Promise.allSettled([
            projectService.getInvitations(),
            groupService.getInvitations(),
        ]);
        setInvitations([
            ...(p.status === 'fulfilled' ? normalize('project', p.value) : []),
            ...(g.status === 'fulfilled' ? normalize('group', g.value) : []),
        ]);
    }, []);

    useEffect(() => {
        load();
        const interval = setInterval(load, POLL_MS);
        window.addEventListener('focus', load);
        return () => {
            clearInterval(interval);
            window.removeEventListener('focus', load);
        };
    }, [load]);

    useEffect(() => {
        if (!open) return;
        const onPointerDown = (e) => {
            if (ref.current && !ref.current.contains(e.target)) setOpen(false);
        };
        const onKeyDown = (e) => e.key === 'Escape' && setOpen(false);
        document.addEventListener('pointerdown', onPointerDown);
        window.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('pointerdown', onPointerDown);
            window.removeEventListener('keydown', onKeyDown);
        };
    }, [open]);

    const toggle = () => {
        if (!open) {
            setError('');
            load();
        }
        setOpen((o) => !o);
    };

    const handleAccept = async (inv) => {
        setBusyKey(inv.key);
        setError('');
        try {
            await SERVICES[inv.kind].acceptInvitation(inv.id);
            setOpen(false);
            await load();
            navigate(inv.kind === 'project' ? `/projects/${inv.targetId}` : `/groups/${inv.targetId}`);
        } catch (err) {
            setError(getErrorMessage(err, "Impossible d'accepter l'invitation"));
        } finally {
            setBusyKey(null);
        }
    };

    const handleDecline = async (inv) => {
        setBusyKey(inv.key);
        setError('');
        try {
            await SERVICES[inv.kind].declineInvitation(inv.id);
            await load();
        } catch (err) {
            setError(getErrorMessage(err, "Impossible de refuser l'invitation"));
        } finally {
            setBusyKey(null);
        }
    };

    const count = invitations.length;

    return (
        <div ref={ref} className="relative">
            <Button variant="ghost" size="icon" onClick={toggle}
                aria-label={count > 0 ? `Notifications (${count})` : 'Notifications'}>
                <Bell className="h-5 w-5 text-red-900" />
            </Button>
            {count > 0 && (
                <span className="pointer-events-none absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center">
                    {count}
                </span>
            )}

            {open && (
                <div className="absolute right-0 top-full mt-2 w-80 max-w-[calc(100vw-2rem)] bg-white rounded-xl shadow-2xl border border-gray-100 overflow-hidden z-50">
                    <div className="px-4 py-3 border-b border-gray-100 text-sm font-semibold text-gray-800">
                        Invitations
                    </div>

                    {error && <p className="px-4 pt-3 text-xs text-red-500">{error}</p>}

                    {count === 0 ? (
                        <p className="px-4 py-6 text-center text-sm text-gray-400">
                            Aucune invitation en attente.
                        </p>
                    ) : (
                        <ul className="max-h-96 overflow-y-auto divide-y divide-gray-100">
                            {invitations.map((inv) => (
                                <li key={inv.key} className="p-4 space-y-2">
                                    <p className="text-sm text-gray-700">
                                        <span className="font-semibold">{inv.invitedBy}</span> t'invite sur le{' '}
                                        {inv.kind === 'project' ? 'projet' : 'groupe'}{' '}
                                        <span className="font-semibold">« {inv.title} »</span>
                                    </p>
                                    {inv.sharesGroup && (
                                        <p className="text-xs text-amber-700 bg-amber-50 rounded-md p-2">
                                            Te donne aussi accès au groupe de dépenses lié (montants de chacun visibles).
                                        </p>
                                    )}
                                    <div className="flex gap-2">
                                        <Button className="flex-1 py-1.5 text-sm" disabled={busyKey === inv.key}
                                            onClick={() => handleAccept(inv)}>
                                            Accepter
                                        </Button>
                                        <Button variant="outline" className="flex-1 py-1.5 text-sm"
                                            disabled={busyKey === inv.key}
                                            onClick={() => handleDecline(inv)}>
                                            Refuser
                                        </Button>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}
        </div>
    );
};

export default NotificationsBell;