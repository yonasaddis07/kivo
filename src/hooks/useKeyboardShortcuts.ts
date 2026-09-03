import { useEffect } from 'react';

interface ShortcutHandlers {
  onNewTask?: () => void;
  onSearchFocus?: () => void;
  onEscape?: () => void;
  onToggleFocusTimer?: () => void;
  onShowHelp?: () => void;
  onSwitchToBoard?: () => void;
  onSwitchToRoutines?: () => void;
  onSwitchToNotes?: () => void;
  onSwitchToBooks?: () => void;
  onSwitchToJournal?: () => void;
  onSwitchToToday?: () => void;
  onSwitchToPareto?: () => void;
  onSwitchToReview?: () => void;
  onSwitchToAnalytics?: () => void;
  isFocusModeActive?: boolean;
  isModalOpen?: boolean;
}

export function useKeyboardShortcuts({
  onNewTask,
  onSearchFocus,
  onEscape,
  onToggleFocusTimer,
  onShowHelp,
  onSwitchToBoard,
  onSwitchToRoutines,
  onSwitchToNotes,
  onSwitchToBooks,
  onSwitchToJournal,
  onSwitchToToday,
  onSwitchToPareto,
  onSwitchToReview,
  onSwitchToAnalytics,
  isFocusModeActive = false,
  isModalOpen = false,
}: ShortcutHandlers) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeElement = document.activeElement;
      const isInput =
        activeElement?.tagName === 'INPUT' ||
        activeElement?.tagName === 'TEXTAREA' ||
        activeElement?.tagName === 'SELECT' ||
        (activeElement as HTMLElement)?.isContentEditable;

      // Escape always works
      if (e.key === 'Escape') {
        if (onEscape) {
          e.preventDefault();
          onEscape();
        }
        return;
      }

      // Space toggle timer if focus mode is active and not typing in an input
      if (e.code === 'Space' && isFocusModeActive && !isInput) {
        e.preventDefault();
        onToggleFocusTimer?.();
        return;
      }

      // Ignore standard key bindings if user is typing inside an input/textarea
      if (isInput) return;

      const isModifierKey = e.ctrlKey || e.metaKey || e.altKey;

      // '1' to switch to Board view
      if (e.key === '1' && !isModalOpen && !isFocusModeActive && !isModifierKey) {
        e.preventDefault();
        onSwitchToBoard?.();
        return;
      }

      // 'R' to switch to Routines view
      if ((e.key === 'r' || e.key === 'R') && !isModalOpen && !isFocusModeActive && !isModifierKey) {
        e.preventDefault();
        onSwitchToRoutines?.();
        return;
      }

      // '2' to switch to Notes view
      if (e.key === '2' && !isModalOpen && !isFocusModeActive && !isModifierKey) {
        e.preventDefault();
        onSwitchToNotes?.();
        return;
      }

      // '3' to switch to Books view
      if (e.key === '3' && !isModalOpen && !isFocusModeActive && !isModifierKey) {
        e.preventDefault();
        onSwitchToBooks?.();
        return;
      }

      // '4' to switch to Journal view
      if (e.key === '4' && !isModalOpen && !isFocusModeActive && !isModifierKey) {
        e.preventDefault();
        onSwitchToJournal?.();
        return;
      }

      // '5' to switch to Today view
      if (e.key === '5' && !isModalOpen && !isFocusModeActive && !isModifierKey) {
        e.preventDefault();
        onSwitchToToday?.();
        return;
      }

      // '6' to switch to 80/20 view
      if (e.key === '6' && !isModalOpen && !isFocusModeActive && !isModifierKey) {
        e.preventDefault();
        onSwitchToPareto?.();
        return;
      }

      // '7' to switch to Review view
      if (e.key === '7' && !isModalOpen && !isFocusModeActive && !isModifierKey) {
        e.preventDefault();
        onSwitchToReview?.();
        return;
      }

      // '8' to switch to Analytics view
      if (e.key === '8' && !isModalOpen && !isFocusModeActive && !isModifierKey) {
        e.preventDefault();
        onSwitchToAnalytics?.();
        return;
      }

      // 'N' for new task / note / book / journal entry
      if ((e.key === 'n' || e.key === 'N') && !isModifierKey) {
        if (!isModalOpen && !isFocusModeActive) {
          e.preventDefault();
          onNewTask?.();
        }
        return;
      }

      // '/' to focus search
      if (e.key === '/' && !isModifierKey) {
        if (!isModalOpen && !isFocusModeActive) {
          e.preventDefault();
          onSearchFocus?.();
        }
        return;
      }

      // '?' for keyboard shortcuts help
      if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (!isFocusModeActive) {
          e.preventDefault();
          onShowHelp?.();
        }
        return;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    onNewTask,
    onSearchFocus,
    onEscape,
    onToggleFocusTimer,
    onShowHelp,
    onSwitchToBoard,
    onSwitchToRoutines,
    onSwitchToNotes,
    onSwitchToBooks,
    onSwitchToJournal,
    onSwitchToToday,
    onSwitchToPareto,
    onSwitchToReview,
    onSwitchToAnalytics,
    isFocusModeActive,
    isModalOpen,
  ]);
}


