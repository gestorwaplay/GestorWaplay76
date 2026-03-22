import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Bell, X } from 'lucide-react';

interface ReminderModalProps {
  isOpen: boolean;
  daysRemaining: number;
  onClose: () => void;
  onDismiss: () => void;
}

export function ReminderModal({ isOpen, daysRemaining, onClose, onDismiss }: ReminderModalProps) {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-white/10 rounded-2xl p-6 max-w-sm w-full shadow-2xl"
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="bg-amber-500/10 p-2 rounded-full text-amber-500">
              <Bell className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-neutral-900 dark:text-white">Atenção!</h2>
          </div>
          <p className="text-neutral-600 dark:text-slate-400 mb-6 font-medium">
            Seu plano vence em {daysRemaining} {daysRemaining === 1 ? 'dia' : 'dias'}. Renove agora para não perder o acesso!
          </p>
          <div className="flex flex-col gap-3">
            <button
              onClick={onClose}
              className="w-full bg-green-600 hover:bg-green-700 text-white py-2.5 rounded-lg font-bold transition-all shadow-lg shadow-green-600/20"
            >
              OK
            </button>
            <button
              onClick={onDismiss}
              className="w-full text-neutral-500 dark:text-slate-500 hover:text-neutral-900 dark:hover:text-white py-2 rounded-lg font-medium transition-colors text-sm"
            >
              Não mostrar novamente
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
