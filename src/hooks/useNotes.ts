import { useState, useEffect, useCallback, useRef } from 'react';
import { Note, NoteColor, NotePriority } from '../types/note';
import { dbService } from '../services/database';

export function useNotes() {
  const [notes, setNotes] = useState<Note[]>(() => dbService.getCachedNotes() || []);
  const [isLoadingNotes, setIsLoadingNotes] = useState<boolean>(() => !dbService.getCachedNotes());
  const notesRef = useRef(notes);
  notesRef.current = notes;

  const commitNotes = useCallback((next: Note[]) => {
    notesRef.current = next;
    setNotes(next);
    dbService.setCachedNotes(next);
  }, []);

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
      isBold?: boolean;
    }): Promise<Note> => {
      const now = Date.now();
      const newNote: Note = {
        id: crypto.randomUUID(),
        title: noteData.title.trim(),
        content: noteData.content?.trim() || '',
        color: noteData.color || 'yellow',
        category: noteData.category || 'idea',
        tag: noteData.tag?.trim() || 'Idea',
        priority: noteData.priority || 'medium',
        pinned: Boolean(noteData.pinned),
        isBold: Boolean(noteData.isBold),
        createdAt: now,
        updatedAt: now,
      };

      commitNotes([newNote, ...notesRef.current]);
      await dbService.saveNote(newNote);
      return newNote;
    },
    [commitNotes]
  );

  // Update Note
  const updateNote = useCallback(
    async (id: string, updates: Partial<Omit<Note, 'id' | 'createdAt'>>) => {
      const now = Date.now();
      const target = notesRef.current.find((note) => note.id === id);
      if (!target) return;
      const updated: Note = { ...target, ...updates, updatedAt: now };
      commitNotes(notesRef.current.map((note) => note.id === id ? updated : note));
      await dbService.saveNote(updated);
    },
    [commitNotes]
  );

  // Toggle Pin Note
  const togglePinNote = useCallback(
    async (id: string) => {
      const target = notesRef.current.find((n) => n.id === id);
      if (!target) return;
      const nextPinned = !target.pinned;
      await updateNote(id, { pinned: nextPinned });
    },
    [updateNote]
  );

  // Toggle Bold Note
  const toggleBoldNote = useCallback(
    async (id: string) => {
      const target = notesRef.current.find((n) => n.id === id);
      if (!target) return;
      const nextBold = !target.isBold;
      await updateNote(id, { isBold: nextBold });
    },
    [updateNote]
  );

  // Delete Note
  const deleteNote = useCallback(async (id: string) => {
    commitNotes(notesRef.current.filter((note) => note.id !== id));
    await dbService.deleteNote(id);
  }, [commitNotes]);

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
    toggleBoldNote,
    clearAllNotes,
  };
}
