import { useContext, useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Settings as SettingsIcon, X, LogOut, KeyRound, PiggyBank } from 'lucide-react';
import { Context } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';
import SavingsAccountsSettings from './SavingsAccountsSettings';
import SettingsSection from './SettingsSection';
import PasswordSettings from './PasswordSettings';

const SettingsMenu = ({ variant = 'icon', onOpen }) => {
    const { logout } = useContext(Context);
    const [isOpen, setIsOpen] = useState(false);
    const [openSection, setOpenSection] = useState(null);

    const toggleSection = (name) => setOpenSection((current) => (current === name ? null : name));

    const open = () => {
        setIsOpen(true);
        if (onOpen) onOpen();
    };

    const close = () => {
        setIsOpen(false);
        setOpenSection(null);
    };

    // Fermeture avec la touche Échap
    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (e) => e.key === 'Escape' && close();
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [isOpen]);

    const handleLogout = () => {
        close();
        logout();
    };

    const modal = (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-60 flex items-center justify-center p-4">
                    <motion.div
                        key="settings-overlay"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={close}
                        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
                    />

                    <motion.div
                        key="settings-panel"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Paramètres"
                        initial={{ opacity: 0, scale: 0.95, y: 10 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 10 }}
                        className="relative w-full max-w-md max-h-[85vh] overflow-y-auto bg-white rounded-2xl shadow-2xl p-6 space-y-6"
                    >
                        <div className="flex items-center justify-between">
                            <h2 className="text-lg font-bold text-red-900">Paramètres</h2>
                            <Button variant="ghost" size="icon" onClick={close} aria-label="Fermer">
                                <X className="h-5 w-5" />
                            </Button>
                        </div>

                        <div className="space-y-3">
                            <SettingsSection
                                icon={KeyRound}
                                title="Mot de passe"
                                isOpen={openSection === 'password'}
                                onToggle={() => toggleSection('password')}
                            >
                                <PasswordSettings />
                            </SettingsSection>

                            <SettingsSection
                                icon={PiggyBank}
                                title="Comptes épargne"
                                isOpen={openSection === 'savings'}
                                onToggle={() => toggleSection('savings')}
                            >
                                <SavingsAccountsSettings />
                            </SettingsSection>
                        </div>

                        <div className="pt-4 border-t border-gray-100">
                            <Button
                                variant="destructive"
                                className="w-full flex items-center justify-center gap-2 py-3"
                                onClick={handleLogout}
                            >
                                <LogOut className="h-4 w-4" />
                                Se déconnecter
                            </Button>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );

    return (
        <>
            {variant === 'icon' ? (
                <Button variant="ghost" size="icon" onClick={open} aria-label="Paramètres">
                    <SettingsIcon className="h-5 w-5 text-red-900" />
                </Button>
            ) : (
                <button
                    onClick={open}
                    className="flex w-full items-center gap-3 p-3 rounded-xl hover:bg-red-50 text-gray-700 font-medium transition-all group"
                >
                    <div className="bg-gray-50 group-hover:bg-white p-2 rounded-lg transition-colors">
                        <SettingsIcon className="h-5 w-5 text-gray-500 group-hover:text-red-600" />
                    </div>
                    Paramètres
                </button>
            )}

            {createPortal(modal, document.body)}
        </>
    );
};

export default SettingsMenu;