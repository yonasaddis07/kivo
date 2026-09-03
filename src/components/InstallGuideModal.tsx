import React from 'react';
import { Download, CheckCircle, X } from 'lucide-react';
import { ClarityLogo } from './ClarityLogo';

interface InstallGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNativeInstall?: () => void;
  canNativeInstall?: boolean;
}

export const InstallGuideModal: React.FC<InstallGuideModalProps> = ({
  isOpen,
  onClose,
  onNativeInstall,
  canNativeInstall,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
      <div
        className="relative w-full max-w-lg bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-2xl animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3.5 mb-5">
          <ClarityLogo size={48} className="shadow-md rounded-2xl" />
          <div>
            <h3 className="text-lg font-bold text-slate-900">Install Clarity App</h3>
            <p className="text-xs text-slate-500">Fast 1-click access right from your Desktop & Taskbar</p>
          </div>
        </div>

        {canNativeInstall ? (
          <div className="mb-6 p-4 rounded-xl bg-purple-50/60 border border-purple-200 text-center">
            <p className="text-sm font-semibold text-purple-900 mb-3">
              Ready to install as a standalone desktop app!
            </p>
            <button
              onClick={() => {
                onNativeInstall?.();
                onClose();
              }}
              className="w-full py-2.5 px-4 text-sm font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-xl shadow-md transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4 stroke-[2.5]" />
              <span>Install to Desktop & Taskbar Now</span>
            </button>
          </div>
        ) : (
          <div className="space-y-4 mb-6">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3">
              <div className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center font-bold text-xs text-purple-700 shrink-0">
                1
              </div>
              <div className="text-xs text-slate-700 leading-relaxed">
                <span className="font-bold text-slate-900 block mb-0.5">Installed on your Desktop & Startup:</span>
                ፈጽም is already linked to your <strong>Desktop</strong> and set to automatically open whenever you turn on your laptop.
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3">
              <div className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center font-bold text-xs text-purple-700 shrink-0">
                2
              </div>
              <div className="text-xs text-slate-700 leading-relaxed">
                <span className="font-bold text-slate-900 block mb-0.5">Browser App Install:</span>
                In Chrome / Edge, look for the <strong>Install</strong> icon in your browser address bar to install as a native app window.
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3">
              <div className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center font-bold text-xs text-purple-700 shrink-0">
                3
              </div>
              <div className="text-xs text-slate-700 leading-relaxed">
                <span className="font-bold text-slate-900 block mb-0.5">Pin to Taskbar:</span>
                Right-click the ፈጽም icon on your Windows taskbar and click <strong>"Pin to taskbar"</strong>.
              </div>
            </div>
          </div>
        )}

        <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
            <CheckCircle className="w-4 h-4 text-emerald-600" />
            <span>Works 100% offline</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
