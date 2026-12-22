import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { ChecklistItem, ChecklistCategory, ChecklistPriority, ChecklistStats } from '../types/checklist';
import { dbService } from '../services/database';
import { triggerCompletionConfetti } from '../utils/helpers';

export function useChecklist() {
  const [items, setItems] = useState<ChecklistItem[]>(() => dbService.getCachedChecklistItems() || []);
  const [isLoading, setIsLoading] = useState<boolean>(() => !dbService.getCachedChecklistItems());
  const itemsRef = useRef(items);
  itemsRef.current = items;

  const commitItems = useCallback((next: ChecklistItem[]) => {
    itemsRef.current = next;
    setItems(next);
    dbService.setCachedChecklistItems(next);
  }, []);

  // Load items on mount
  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const loadedItems = await dbService.getAllChecklistItems();
        if (mounted) {
          setItems(loadedItems);
          dbService.setCachedChecklistItems(loadedItems);
          setIsLoading(false);
        }
      } catch (err) {
        console.error('Failed to load checklist items:', err);
        if (mounted) setIsLoading(false);
      }
    };

    load();
    return () => {
      mounted = false;
    };
  }, []);

  // Statistics
  const stats: ChecklistStats = useMemo(() => {
    const total = items.length;
    const completed = items.filter((i) => i.completed).length;
    const pending = total - completed;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

    return {
      total,
      completed,
      pending,
      completionRate,
    };
  }, [items]);

  // Add Item
  const addItem = useCallback(
    async (params: {
      title: string;
      category?: ChecklistCategory;
      priority?: ChecklistPriority;
      dueDate?: string;
      notes?: string;
    }): Promise<ChecklistItem | null> => {
      const cleanTitle = params.title.trim();
      if (!cleanTitle) return null;

      const now = Date.now();
      const newItem: ChecklistItem = {
        id: crypto.randomUUID(),
        title: cleanTitle,
        completed: false,
        category: params.category || 'general',
        priority: params.priority || 'medium',
        dueDate: params.dueDate || undefined,
        notes: params.notes?.trim() || undefined,
        order: itemsRef.current.length,
        createdAt: now,
        updatedAt: now,
      };

      const next = [...itemsRef.current, newItem];
      commitItems(next);
      await dbService.saveChecklistItem(newItem);
      return newItem;
    },
    [commitItems]
  );

  // Add multiple items in batch (e.g. from pasted multiline text or presets)
  const addItemsBatch = useCallback(
    async (titles: string[], category: ChecklistCategory = 'general') => {
      const cleanTitles = titles
        .map((t) => t.replace(/^[\s•●▪◦·*-]+/, '').trim())
        .filter(Boolean);

      if (cleanTitles.length === 0) return;

      const now = Date.now();
      const currentLength = itemsRef.current.length;
      const newItems: ChecklistItem[] = cleanTitles.map((title, idx) => ({
        id: crypto.randomUUID(),
        title,
        completed: false,
        category,
        priority: 'medium',
        order: currentLength + idx,
        createdAt: now,
        updatedAt: now,
      }));

      const next = [...itemsRef.current, ...newItems];
      commitItems(next);
      await dbService.saveChecklistItemsBulk(newItems);
    },
    [commitItems]
  );

  // Toggle item completed status
  const toggleItem = useCallback(
    async (id: string) => {
      const target = itemsRef.current.find((item) => item.id === id);
      if (!target) return;

      const completed = !target.completed;
      const now = Date.now();

      const updated: ChecklistItem = {
        ...target,
        completed,
        completedAt: completed ? now : undefined,
        updatedAt: now,
      };

      const next = itemsRef.current.map((item) => (item.id === id ? updated : item));
      commitItems(next);
      await dbService.saveChecklistItem(updated);

      if (completed) {
        // Trigger celebratory confetti
        triggerCompletionConfetti();
      }
    },
    [commitItems]
  );

  // Update item details
  const updateItem = useCallback(
    async (id: string, updates: Partial<Omit<ChecklistItem, 'id' | 'createdAt'>>) => {
      const target = itemsRef.current.find((item) => item.id === id);
      if (!target) return;

      const updated: ChecklistItem = {
        ...target,
        ...updates,
        updatedAt: Date.now(),
      };

      const next = itemsRef.current.map((item) => (item.id === id ? updated : item));
      commitItems(next);
      await dbService.saveChecklistItem(updated);
    },
    [commitItems]
  );

  // Delete item
  const deleteItem = useCallback(
    async (id: string) => {
      const next = itemsRef.current.filter((item) => item.id !== id);
      commitItems(next);
      await dbService.deleteChecklistItem(id);
    },
    [commitItems]
  );

  // Clear completed items
  const clearCompleted = useCallback(async () => {
    const remaining = itemsRef.current.filter((item) => !item.completed);
    commitItems(remaining);
    await dbService.clearAllChecklistItems();
    if (remaining.length > 0) {
      await dbService.saveChecklistItemsBulk(remaining);
    }
  }, [commitItems]);

  // Clear all items
  const clearAll = useCallback(async () => {
    commitItems([]);
    await dbService.clearAllChecklistItems();
  }, [commitItems]);

  // Mark all items done or undone
  const toggleAll = useCallback(
    async (completed: boolean) => {
      const now = Date.now();
      const updated = itemsRef.current.map((item) => ({
        ...item,
        completed,
        completedAt: completed ? now : undefined,
        updatedAt: now,
      }));
      commitItems(updated);
      await dbService.saveChecklistItemsBulk(updated);
      if (completed && updated.length > 0) {
        triggerCompletionConfetti();
      }
    },
    [commitItems]
  );

  return {
    items,
    stats,
    isLoading,
    addItem,
    addItemsBatch,
    toggleItem,
    updateItem,
    deleteItem,
    clearCompleted,
    clearAll,
    toggleAll,
  };
}
