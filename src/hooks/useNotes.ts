import { useState, useEffect, useCallback } from 'react';
import { Note, NoteColor, NotePriority } from '../types/note';
import { dbService } from '../services/database';

export function useNotes() {
  const [notes, setNotes] = useState<Note[]>(() => dbService.getCachedNotes() || []);
  const [isLoadingNotes, setIsLoadingNotes] = useState<boolean>(() => !dbService.getCachedNotes());

  // Load notes on mount in background
  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const data = await dbService.getAllNotes();
        if (mounted) {
          setNotes(data);
          setIsLoadingNotes(false);
        }
      } catch (err) {
        console.error('Failed to load sticky notes from IndexedDB:', err);
        if (mounted) setIsLoadingNotes(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, []);

  // Create Note
  const createNote = useCallback(
    async (noteData: {
      title: string;
      content?: string;
      color?: NoteColor;
      category?: Note['category'];
      tag?: string;
      priority?: NotePriority;
      pinned?: boolean;
    }): Promise<Note> => {
      const now = Date.now();
      const newNote: Note = {
        id: `note-${now}-${Math.random().toString(36).substring(2, 7)}`,
        title: noteData.title.trim(),
        content: noteData.content?.trim() || '',
        color: noteData.color || 'yellow',
        category: noteData.category || 'idea',
        tag: noteData.tag?.trim() || 'Idea',
        priority: noteData.priority || 'medium',
        pinned: Boolean(noteData.pinned),
        createdAt: now,
        updatedAt: now,
      };

      setNotes((prev) => {
        const next = [newNote, ...prev];
        dbService.setCachedNotes(next);
        return next;
      });
      dbService.saveNote(newNote);
      return newNote;
    },
    []
  );

  // Update Note
  const updateNote = useCallback(
    async (id: string, updates: Partial<Omit<Note, 'id' | 'createdAt'>>) => {
      const now = Date.now();
      setNotes((prev) => {
        const next = prev.map((n) => {
          if (n.id === id) {
            return {
              ...n,
              ...updates,
              updatedAt: now,
            };
          }
          return n;
        });
        dbService.setCachedNotes(next);
        return next;
      });

      const target = notes.find((n) => n.id === id);
      if (target) {
        const updated: Note = {
          ...target,
          ...updates,
          updatedAt: now,
        };
        dbService.saveNote(updated);
      }
    },
    [notes]
  );

  // Toggle Pin Note
  const togglePinNote = useCallback(
    async (id: string) => {
      const target = notes.find((n) => n.id === id);
      if (!target) return;
      const nextPinned = !target.pinned;
      await updateNote(id, { pinned: nextPinned });
    },
    [notes, updateNote]
  );

  // Delete Note
  const deleteNote = useCallback(async (id: string) => {
    setNotes((prev) => {
      const next = prev.filter((n) => n.id !== id);
      dbService.setCachedNotes(next);
      return next;
    });
    dbService.deleteNote(id);
  }, []);

  // Clear all notes
  const clearAllNotes = useCallback(async () => {
    setNotes([]);
    dbService.setCachedNotes([]);
    await dbService.clearAllNotes();
  }, []);

  return {
    notes,
    isLoadingNotes,
    createNote,
    updateNote,
    deleteNote,
    togglePinNote,
    clearAllNotes,
  };
}
