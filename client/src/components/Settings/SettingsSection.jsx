import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown } from 'lucide-react';

const SettingsSection = ({ icon: Icon, title, isOpen, onToggle, children }) => (
    <div className="border border-gray-100 rounded-xl overflow-hidden">
        <button
            type="button"
            onClick={onToggle}
            aria-expanded={isOpen}
            className="flex w-full items-center justify-between gap-3 p-3 text-left hover:bg-gray-50 transition-colors"
        >
            <span className="flex items-center gap-3 font-medium text-gray-800">
                <span className="bg-gray-50 p-2 rounded-lg">
                    <Icon className="h-4 w-4 text-gray-500" />
                </span>
                {title}
            </span>
            <ChevronDown
                className={`h-4 w-4 text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
            />
        </button>

        <AnimatePresence initial={false}>
            {isOpen && (
                <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                >
                    <div className="p-4 border-t border-gray-100">{children}</div>
                </motion.div>
            )}
        </AnimatePresence>
    </div>
);

export default SettingsSection;