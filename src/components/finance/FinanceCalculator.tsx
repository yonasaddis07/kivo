import React, { useEffect, useRef, useState } from 'react';
import { Delete, X } from 'lucide-react';
import { evaluateCalcExpression } from '../../utils/calc';

interface FinanceCalculatorProps {
  initialValue?: string;
  currencyLabel: string;
  onUse: (value: number) => void;
  onClose: () => void;
}

const KEYS: { label: string; value: string; kind?: 'op' | 'action' | 'equals' }[] = [
  { label: 'C', value: 'clear', kind: 'action' },
  { label: '⌫', value: 'back', kind: 'action' },
  { label: '%', value: 'percent', kind: 'action' },
  { label: '÷', value: '÷', kind: 'op' },
  { label: '7', value: '7' },
  { label: '8', value: '8' },
  { label: '9', value: '9' },
  { label: '×', value: '×', kind: 'op' },
  { label: '4', value: '4' },
  { label: '5', value: '5' },
  { label: '6', value: '6' },
  { label: '−', value: '−', kind: 'op' },
  { label: '1', value: '1' },
  { label: '2', value: '2' },
  { label: '3', value: '3' },
  { label: '+', value: '+', kind: 'op' },
  { label: '0', value: '0' },
  { label: '00', value: '00' },
  { label: '.', value: '.' },
  { label: '=', value: 'equals', kind: 'equals' },
];

const OP_CHARS = ['+', '−', '×', '÷'];

export const FinanceCalculator: React.FC<FinanceCalculatorProps> = ({
  initialValue = '',
  currencyLabel,
  onUse,
  onClose,
}) => {
  const [expr, setExpr] = useState(initialValue);
  const rootRef = useRef<HTMLDivElement>(null);

  const preview = evaluateCalcExpression(expr);
  const hasOperator = OP_CHARS.some((op) => expr.slice(1).includes(op));

  const press = (value: string) => {
    setExpr((cur) => {
      if (value === 'clear') return '';
      if (value === 'back') return cur.slice(0, -1);
      if (value === 'equals') {
        const r = evaluateCalcExpression(cur);
        return r === null ? cur : String(r);
      }
      if (value === 'percent') {
        const r = evaluateCalcExpression(cur);
        return r === null ? cur : String(Math.round((r / 100) * 1e6) / 1e6);
      }
      if (OP_CHARS.includes(value)) {
        if (!cur) return value === '−' ? '−' : cur;
        const last = cur.slice(-1);
        return OP_CHARS.includes(last) ? cur.slice(0, -1) + value : cur + value;
      }
      if (value === '.') {
        const lastNum = cur.split(/[+−×÷]/).pop() || '';
        if (lastNum.includes('.')) return cur;
        return cur + (lastNum ? '.' : '0.');
      }
      return cur + value;
    });
  };

  const handleUse = () => {
    const r = evaluateCalcExpression(expr);
    if (r !== null && r > 0) onUse(r);
  };

  // Keyboard focus & close on outside click
  useEffect(() => {
    rootRef.current?.focus();
    const handleOutsideClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      if (rootRef.current?.contains(target)) return;
      if (target.closest('[data-finance-calc-toggle]')) return;
      onClose();
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [onClose]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    const k = e.key;
    if (/^[0-9]$/.test(k)) press(k);
    else if (k === '.' || k === ',') press('.');
    else if (k === '+') press('+');
    else if (k === '-') press('−');
    else if (k === '*' || k === 'x') press('×');
    else if (k === '/') press('÷');
    else if (k === '%') press('percent');
    else if (k === 'Backspace') press('back');
    else if (k === 'Delete' || k.toLowerCase() === 'c') press('clear');
    else if (k === '=') press('equals');
    else if (k === 'Enter') handleUse();
    else if (k === 'Escape') onClose();
    else return;
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <div
      ref={rootRef}
      tabIndex={-1}
      onKeyDown={onKeyDown}
      className="w-64 p-3 rounded-2xl glass-panel shadow-xl outline-none space-y-2.5 animate-in fade-in zoom-in-95 duration-100"
      role="dialog"
      aria-label="Calculator"
    >
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Calculator
        </span>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
          aria-label="Close calculator"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Display */}
      <div className="px-3 py-2 rounded-xl bg-white/70 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-700/70 text-right">
        <div className="text-[11px] font-mono text-slate-400 h-4 truncate">
          {hasOperator && preview !== null ? `= ${preview.toLocaleString()}` : '\u00a0'}
        </div>
        <div className="text-xl font-black font-mono tabular-nums text-slate-900 dark:text-white truncate">
          {expr || '0'}
        </div>
      </div>

      {/* Keypad */}
      <div className="grid grid-cols-4 gap-1.5">
        {KEYS.map((key) => (
          <button
            key={key.value}
            type="button"
            onClick={() => press(key.value)}
            className={`h-9 rounded-xl text-sm font-bold cursor-pointer transition-colors active:scale-95 ${
              key.kind === 'equals'
                ? 'glass-btn-primary'
                : key.kind === 'op'
                ? 'bg-slate-900/5 dark:bg-white/10 text-emerald-700 dark:text-emerald-300 hover:bg-slate-900/10 dark:hover:bg-white/15'
                : key.kind === 'action'
                ? 'bg-slate-900/5 dark:bg-white/10 text-slate-500 dark:text-slate-300 hover:bg-slate-900/10 dark:hover:bg-white/15'
                : 'bg-white/80 dark:bg-slate-800/80 text-slate-900 dark:text-white hover:bg-white dark:hover:bg-slate-700'
            }`}
            aria-label={key.value === 'back' ? 'Backspace' : key.label}
          >
            {key.value === 'back' ? <Delete className="w-4 h-4 mx-auto" /> : key.label}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={handleUse}
        disabled={preview === null || preview <= 0}
        className="w-full py-2 rounded-xl text-xs font-bold glass-btn-primary cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
      >
        Use {preview !== null && preview > 0 ? `${preview.toLocaleString()} ${currencyLabel}` : 'amount'}
      </button>
    </div>
  );
};
