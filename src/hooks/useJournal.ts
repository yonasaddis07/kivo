import { useState, useEffect, useCallback, useMemo } from 'react';
import { JournalEntry, JournalMood, JournalStats } from '../types/journal';
import { dbService } from '../services/database';

export function useJournal() {
  const [entries, setEntries] = useState<JournalEntry[]>(() => dbService.getCachedJournalEntries() || []);
  const [isLoading, setIsLoading] = useState<boolean>(() => !dbService.getCachedJournalEntries());

  // Load from IndexedDB
  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const data = await dbService.getAllJournalEntries();
        if (mounted) {
          setEntries(data);
          setIsLoading(false);
        }
      } catch (err) {
        console.error('Failed to load journal entries from IndexedDB:', err);
        if (mounted) setIsLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, []);

  // Compute Journal Statistics (Streaks, Word Count, Mood Trends)
  const journalStats: JournalStats = useMemo(() => {
    const totalEntries = entries.length;

    // Mood counts
    const moodCounts: Record<JournalMood, number> = {
      great: 0,
      good: 0,
      neutral: 0,
      difficult: 0,
      tired: 0,
    };

    let totalWords = 0;
    const datesSet = new Set<string>();
    const currentMonthPrefix = new Date().toISOString().substring(0, 7); // YYYY-MM
    let thisMonthEntries = 0;

    entries.forEach((e) => {
      if (e.mood && moodCounts[e.mood] !== undefined) {
        moodCounts[e.mood]++;
      }
      if (e.date) {
        datesSet.add(e.date);
        if (e.date.startsWith(currentMonthPrefix)) {
          thisMonthEntries++;
        }
      }
      // Count words
      const text = [e.title, e.content, e.highlight, e.lessonLearned, ...(e.gratitude || [])]
        .filter(Boolean)
        .join(' ');
      const words = text.trim() ? text.trim().split(/\s+/).length : 0;
      totalWords += words;
    });

    // Calculate streaks
    const uniqueDates = Array.from(datesSet).sort(); // chronological ascending
    let currentStreak = 0;
    let longestStreak = 0;

    if (uniqueDates.length > 0) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const todayStr = today.toISOString().split('T')[0];

      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split('T')[0];

      // Check if logged today or yesterday for active streak
      const hasToday = datesSet.has(todayStr);
      const hasYesterday = datesSet.has(yesterdayStr);

      if (hasToday || hasYesterday) {
        let checkDate = hasToday ? today : yesterday;
        while (true) {
          const dateStr = checkDate.toISOString().split('T')[0];
          if (datesSet.has(dateStr)) {
            currentStreak++;
            checkDate.setDate(checkDate.getDate() - 1);
          } else {
            break;
          }
        }
      }

      // Calculate longest streak across all history
      let tempStreak = 0;
      let lastTimestamp: number | null = null;
      uniqueDates.forEach((dStr) => {
        const parts = dStr.split('-').map(Number);
        const curDate = new Date(parts[0], parts[1] - 1, parts[2]);
        const curTimestamp = curDate.getTime();

        if (lastTimestamp === null) {
          tempStreak = 1;
        } else {
          const dayDiff = Math.round((curTimestamp - lastTimestamp) / (1000 * 60 * 60 * 24));
          if (dayDiff === 1) {
            tempStreak++;
          } else if (dayDiff > 1) {
            tempStreak = 1;
          }
        }
        lastTimestamp = curTimestamp;
        if (tempStreak > longestStreak) {
          longestStreak = tempStreak;
        }
      });
    }

    return {
      totalEntries,
      currentStreak,
      longestStreak: Math.max(longestStreak, currentStreak),
      totalWords,
      moodCounts,
      thisMonthEntries,
    };
  }, [entries]);

  // Create Journal Entry
  const createEntry = useCallback(
    async (data: {
      date: string;
      title: string;
      content: string;
      mood: JournalMood;
      energyLevel?: number;
      tags?: string[];
      gratitude?: string[];
      highlight?: string;
      lessonLearned?: string;
      promptUsed?: string;
      pinned?: boolean;
    }): Promise<JournalEntry> => {
      const now = Date.now();
      const textToCount = [data.title, data.content, data.highlight, data.lessonLearned, ...(data.gratitude || [])]
        .filter(Boolean)
        .join(' ');
      const wordCount = textToCount.trim() ? textToCount.trim().split(/\s+/).length : 0;

      const newEntry: JournalEntry = {
        id: `journal-${now}-${Math.random().toString(36).substring(2, 7)}`,
        date: data.date || new Date().toISOString().split('T')[0],
        title: data.title.trim() || 'Untitled Reflection',
        content: data.content?.trim() || '',
        mood: data.mood || 'good',
        energyLevel: data.energyLevel || 4,
        tags: (data.tags || []).map((t) => t.trim()).filter(Boolean),
        gratitude: (data.gratitude || []).map((g) => g.trim()).filter(Boolean),
        highlight: data.highlight?.trim() || undefined,
        lessonLearned: data.lessonLearned?.trim() || undefined,
        promptUsed: data.promptUsed?.trim() || undefined,
        pinned: Boolean(data.pinned),
        wordCount,
        createdAt: now,
        updatedAt: now,
      };

      setEntries((prev) => {
        const next = [newEntry, ...prev].sort((a, b) =>
          b.date === a.date ? b.createdAt - a.createdAt : b.date.localeCompare(a.date)
        );
        dbService.setCachedJournalEntries(next);
        return next;
      });

      dbService.saveJournalEntry(newEntry);
      return newEntry;
    },
    []
  );

  // Update Journal Entry
  const updateEntry = useCallback(
    async (id: string, updates: Partial<Omit<JournalEntry, 'id' | 'createdAt'>>) => {
      const now = Date.now();

      setEntries((prev) => {
        const next = prev.map((e) => {
          if (e.id === id) {
            const merged = { ...e, ...updates, updatedAt: now };
            const textToCount = [
              merged.title,
              merged.content,
              merged.highlight,
              merged.lessonLearned,
              ...(merged.gratitude || []),
            ]
              .filter(Boolean)
              .join(' ');
            merged.wordCount = textToCount.trim() ? textToCount.trim().split(/\s+/).length : 0;
            return merged;
          }
          return e;
        });

        const sorted = next.sort((a, b) =>
          b.date === a.date ? b.createdAt - a.createdAt : b.date.localeCompare(a.date)
        );
        dbService.setCachedJournalEntries(sorted);
        return sorted;
      });

      const target = entries.find((e) => e.id === id);
      if (target) {
        const merged: JournalEntry = {
          ...target,
          ...updates,
          updatedAt: now,
        };
        const textToCount = [
          merged.title,
          merged.content,
          merged.highlight,
          merged.lessonLearned,
          ...(merged.gratitude || []),
        ]
          .filter(Boolean)
          .join(' ');
        merged.wordCount = textToCount.trim() ? textToCount.trim().split(/\s+/).length : 0;
        dbService.saveJournalEntry(merged);
      }
    },
    [entries]
  );

  // Toggle Pin
  const togglePinEntry = useCallback(
    async (id: string) => {
      const target = entries.find((e) => e.id === id);
      if (!target) return;
      await updateEntry(id, { pinned: !target.pinned });
    },
    [entries, updateEntry]
  );

  // Delete Entry
  const deleteEntry = useCallback(async (id: string) => {
    setEntries((prev) => {
      const next = prev.filter((e) => e.id !== id);
      dbService.setCachedJournalEntries(next);
      return next;
    });
    dbService.deleteJournalEntry(id);
  }, []);

  // Clear All
  const clearAllEntries = useCallback(async () => {
    setEntries([]);
    dbService.setCachedJournalEntries([]);
    await dbService.clearAllJournalEntries();
  }, []);

  return {
    entries,
    isLoading,
    journalStats,
    createEntry,
    updateEntry,
    deleteEntry,
    togglePinEntry,
    clearAllEntries,
  };
}
