import React from 'react';
import { Keyboard, X } from 'lucide-react';

interface ShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const shortcuts = [
    { key: 'N', description: 'Create a new task / note / book / reflection' },
    { key: '1', description: 'Switch to Kanban Board' },
    { key: 'R', description: 'Switch to ↻ Daily Routines' },
    { key: '2', description: 'Switch to Sticky Notes' },
    { key: '3', description: 'Switch to Books' },
    { key: '4', description: 'Switch to 📓 Daily Journal' },
    { key: '5', description: "Switch to ⭐ Today's Focus" },
    { key: '6', description: 'Switch to 🎯 80/20 Focus' },
    { key: '7', description: 'Switch to 📊 Weekly Review' },
    { key: '8', description: 'Switch to 📈 Analytics' },
    { key: '/', description: 'Focus search box' },
    { key: 'Esc', description: 'Close open modals or Focus Mode' },
    { key: 'Space', description: 'Start / Pause timer in Focus Mode' },
    { key: 'Ctrl + ↵', description: 'Save item while editing' },
    { key: '?', description: 'Open this keyboard shortcuts reference' },
  ];

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm"
    >
      <div
        className="relative w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-200">
          <div className="flex items-center gap-2 text-slate-900 font-bold text-base">
            <Keyboard className="w-5 h-5 text-purple-600" />
            <span>Keyboard Shortcuts</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2.5 max-h-[60vh] overflow-y-auto pr-1">
          {shortcuts.map((sc) => (
            <div
              key={sc.key}
              className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-200"
            >
              <span className="text-xs text-slate-700 font-medium">{sc.description}</span>
              <kbd className="px-2 py-0.5 text-xs font-mono font-bold text-purple-800 bg-purple-50 border border-purple-200 rounded-lg shadow-xs">
                {sc.key}
              </kbd>
            </div>
          ))}
        </div>

        <div className="mt-6 pt-4 border-t border-slate-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-xl transition-all cursor-pointer shadow-sm"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};


