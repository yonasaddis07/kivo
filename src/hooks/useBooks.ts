import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Book,
  BookNote,
  BookIdea,
  ReadingSession,
  BookStatsSummary,
  BookStatus,
  BookCategory,
} from '../types/book';
import { dbService } from '../services/database';
import { triggerCompletionConfetti } from '../utils/helpers';

export function useBooks() {
  const [books, setBooks] = useState<Book[]>(() => dbService.getCachedBooks() || []);
  const [isLoadingBooks, setIsLoadingBooks] = useState<boolean>(() => !dbService.getCachedBooks());

  // Load books on mount in background
  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const data = await dbService.getAllBooks();
        if (mounted) {
          setBooks(data);
          setIsLoadingBooks(false);
        }
      } catch (err) {
        console.error('Failed to load books from IndexedDB:', err);
        if (mounted) setIsLoadingBooks(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, []);

  // Compute Book Statistics & Reading Streak
  const bookStats: BookStatsSummary = useMemo(() => {
    const total = books.length;
    const reading = books.filter((b) => b.status === 'reading').length;
    const finished = books.filter((b) => b.status === 'finished').length;
    const wantToRead = books.filter((b) => b.status === 'want-to-read').length;
    const paused = books.filter((b) => b.status === 'paused').length;
    const abandoned = books.filter((b) => b.status === 'abandoned').length;

    let pagesRead = 0;
    books.forEach((b) => {
      if (b.status === 'finished' && b.totalPages) {
        pagesRead += b.totalPages;
      } else if (b.currentPage && b.currentPage > 0) {
        pagesRead += Math.min(b.currentPage, b.totalPages || b.currentPage);
      }
    });

    const activityDates = new Set<string>();
    books.forEach((b) => {
      b.sessions?.forEach((s) => {
        if (s.date) activityDates.add(s.date);
      });
      if (b.updatedAt) {
        const updatedDate = new Date(b.updatedAt).toISOString().split('T')[0];
        activityDates.add(updatedDate);
      }
    });

    const sortedDates = Array.from(activityDates).sort().reverse();
    let streakDays = 0;

    if (sortedDates.length > 0) {
      const today = new Date();
      const todayStr = today.toISOString().split('T')[0];

      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split('T')[0];

      if (sortedDates[0] === todayStr || sortedDates[0] === yesterdayStr) {
        let checkDate = new Date(sortedDates[0]);
        for (const dateStr of sortedDates) {
          const expectedStr = checkDate.toISOString().split('T')[0];
          if (dateStr === expectedStr) {
            streakDays += 1;
            checkDate.setDate(checkDate.getDate() - 1);
          } else {
            break;
          }
        }
      }
    }

    return {
      total,
      reading,
      finished,
      wantToRead,
      paused,
      abandoned,
      pagesRead,
      streakDays: Math.max(streakDays, reading > 0 || finished > 0 ? 1 : 0),
    };
  }, [books]);

  const calculateProgress = (
    currentPage?: number,
    totalPages?: number,
    manualProgress?: number
  ): number => {
    if (totalPages && totalPages > 0 && typeof currentPage === 'number') {
      const p = Math.round((currentPage / totalPages) * 100);
      return Math.min(100, Math.max(0, p));
    }
    if (typeof manualProgress === 'number') {
      return Math.min(100, Math.max(0, manualProgress));
    }
    return 0;
  };

  // Create Book
  const createBook = useCallback(
    async (bookData: {
      title: string;
      author: string;
      cover?: string;
      coverColor?: string;
      description?: string;
      category?: BookCategory;
      status?: BookStatus;
      totalPages?: number;
      currentPage?: number;
      rating?: number;
    }): Promise<Book> => {
      const now = Date.now();
      const status: BookStatus = bookData.status || 'want-to-read';
      const currentPage = bookData.currentPage || 0;
      const totalPages = bookData.totalPages && bookData.totalPages > 0 ? bookData.totalPages : undefined;
      let progress = calculateProgress(currentPage, totalPages);

      let finalStatus = status;
      if (totalPages && currentPage >= totalPages && totalPages > 0) {
        progress = 100;
        finalStatus = 'finished';
      }

      const newBook: Book = {
        id: `book-${now}-${Math.random().toString(36).substring(2, 7)}`,
        title: bookData.title.trim(),
        author: bookData.author.trim(),
        cover: bookData.cover?.trim() || undefined,
        coverColor: bookData.coverColor || 'indigo',
        description: bookData.description?.trim() || undefined,
        category: bookData.category || 'Other',
        status: finalStatus,
        totalPages,
        currentPage,
        progress,
        rating: bookData.rating,
        notes: [],
        ideas: [],
        sessions: [],
        createdAt: now,
        updatedAt: now,
      };

      setBooks((prev) => {
        const next = [newBook, ...prev];
        dbService.setCachedBooks(next);
        return next;
      });
      dbService.saveBook(newBook);

      if (finalStatus === 'finished') {
        triggerCompletionConfetti();
      }

      return newBook;
    },
    []
  );

  // Update Book
  const updateBook = useCallback(
    async (id: string, updates: Partial<Omit<Book, 'id' | 'createdAt'>>) => {
      const now = Date.now();
      let wasJustFinished = false;

      setBooks((prev) => {
        const next = prev.map((b) => {
          if (b.id === id) {
            const totalPages =
              updates.totalPages !== undefined ? updates.totalPages : b.totalPages;
            const currentPage =
              updates.currentPage !== undefined ? updates.currentPage : b.currentPage;
            let progress =
              updates.progress !== undefined
                ? updates.progress
                : calculateProgress(currentPage, totalPages, b.progress);

            let status = updates.status || b.status;

            if (totalPages && typeof currentPage === 'number' && currentPage >= totalPages && totalPages > 0) {
              progress = 100;
              if (status !== 'finished') {
                status = 'finished';
                wasJustFinished = true;
              }
            }

            if (updates.status === 'finished' && b.status !== 'finished') {
              wasJustFinished = true;
              if (totalPages && (!currentPage || currentPage < totalPages)) {
                updates.currentPage = totalPages;
                progress = 100;
              }
            }

            const updated: Book = {
              ...b,
              ...updates,
              status,
              progress,
              totalPages,
              currentPage,
              updatedAt: now,
            };
            return updated;
          }
          return b;
        });
        dbService.setCachedBooks(next);
        return next;
      });

      const target = books.find((b) => b.id === id);
      if (target) {
        const totalPages =
          updates.totalPages !== undefined ? updates.totalPages : target.totalPages;
        const currentPage =
          updates.currentPage !== undefined ? updates.currentPage : target.currentPage;
        let progress =
          updates.progress !== undefined
            ? updates.progress
            : calculateProgress(currentPage, totalPages, target.progress);

        let status = updates.status || target.status;
        if (totalPages && typeof currentPage === 'number' && currentPage >= totalPages && totalPages > 0) {
          progress = 100;
          status = 'finished';
        }

        const updated: Book = {
          ...target,
          ...updates,
          status,
          progress,
          totalPages,
          currentPage,
          updatedAt: now,
        };
        dbService.saveBook(updated);
      }

      if (wasJustFinished) {
        triggerCompletionConfetti();
      }
    },
    [books]
  );

  // Quick Update Reading Progress
  const updateReadingProgress = useCallback(
    async (
      bookId: string,
      newPage: number,
      logSession: boolean = false,
      sessionNote?: string
    ) => {
      const now = Date.now();
      const target = books.find((b) => b.id === bookId);
      if (!target) return;

      const previousPage = target.currentPage || 0;
      const totalPages = target.totalPages;
      const clampedPage = totalPages ? Math.min(newPage, totalPages) : Math.max(0, newPage);
      let progress = calculateProgress(clampedPage, totalPages);

      let status = target.status;
      let wasJustFinished = false;

      if (totalPages && clampedPage >= totalPages && totalPages > 0) {
        progress = 100;
        status = 'finished';
        wasJustFinished = true;
      } else if (target.status === 'want-to-read' || target.status === 'paused') {
        status = 'reading';
      }

      const updatedSessions = [...(target.sessions || [])];
      if (logSession && clampedPage > previousPage) {
        const pagesRead = clampedPage - previousPage;
        const todayStr = new Date().toISOString().split('T')[0];
        const newSession: ReadingSession = {
          id: `session-${now}-${Math.random().toString(36).substring(2, 6)}`,
          bookId,
          date: todayStr,
          startPage: previousPage,
          endPage: clampedPage,
          pagesRead,
          note: sessionNote?.trim() || undefined,
          createdAt: now,
        };
        updatedSessions.unshift(newSession);
      }

      const updatedBook: Book = {
        ...target,
        currentPage: clampedPage,
        progress,
        status,
        sessions: updatedSessions,
        updatedAt: now,
      };

      setBooks((prev) => {
        const next = prev.map((b) => (b.id === bookId ? updatedBook : b));
        dbService.setCachedBooks(next);
        return next;
      });
      dbService.saveBook(updatedBook);

      if (wasJustFinished) {
        triggerCompletionConfetti();
      }
    },
    [books]
  );

  // Delete Book
  const deleteBook = useCallback(async (id: string) => {
    setBooks((prev) => {
      const next = prev.filter((b) => b.id !== id);
      dbService.setCachedBooks(next);
      return next;
    });
    dbService.deleteBook(id);
  }, []);

  // --- Book Notes Handlers ---
  const addBookNote = useCallback(
    async (
      bookId: string,
      noteData: { title: string; content: string; page?: string | number }
    ) => {
      const now = Date.now();
      const newNote: BookNote = {
        id: `bn-${now}-${Math.random().toString(36).substring(2, 6)}`,
        bookId,
        title: noteData.title.trim(),
        content: noteData.content.trim(),
        page: notePageFormat(noteData.page),
        createdAt: now,
        updatedAt: now,
      };

      setBooks((prev) => {
        const next = prev.map((b) => {
          if (b.id === bookId) {
            const updated = {
              ...b,
              notes: [newNote, ...(b.notes || [])],
              updatedAt: now,
            };
            dbService.saveBook(updated);
            return updated;
          }
          return b;
        });
        dbService.setCachedBooks(next);
        return next;
      });
      return newNote;
    },
    []
  );

  const updateBookNote = useCallback(
    async (
      bookId: string,
      noteId: string,
      updates: Partial<Omit<BookNote, 'id' | 'bookId' | 'createdAt'>>
    ) => {
      const now = Date.now();
      setBooks((prev) => {
        const next = prev.map((b) => {
          if (b.id === bookId) {
            const updatedNotes = (b.notes || []).map((n) =>
              n.id === noteId ? { ...n, ...updates, updatedAt: now } : n
            );
            const updated = { ...b, notes: updatedNotes, updatedAt: now };
            dbService.saveBook(updated);
            return updated;
          }
          return b;
        });
        dbService.setCachedBooks(next);
        return next;
      });
    },
    []
  );

  const deleteBookNote = useCallback(async (bookId: string, noteId: string) => {
    const now = Date.now();
    setBooks((prev) => {
      const next = prev.map((b) => {
        if (b.id === bookId) {
          const updatedNotes = (b.notes || []).filter((n) => n.id !== noteId);
          const updated = { ...b, notes: updatedNotes, updatedAt: now };
          dbService.saveBook(updated);
          return updated;
        }
        return b;
      });
      dbService.setCachedBooks(next);
      return next;
    });
  }, []);

  // --- Book Ideas Handlers ---
  const addBookIdea = useCallback(
    async (
      bookId: string,
      ideaData: { title: string; content?: string; page?: string | number }
    ) => {
      const now = Date.now();
      const newIdea: BookIdea = {
        id: `bi-${now}-${Math.random().toString(36).substring(2, 6)}`,
        bookId,
        title: ideaData.title.trim(),
        content: ideaData.content?.trim() || undefined,
        page: notePageFormat(ideaData.page),
        createdAt: now,
        updatedAt: now,
      };

      setBooks((prev) => {
        const next = prev.map((b) => {
          if (b.id === bookId) {
            const updated = {
              ...b,
              ideas: [newIdea, ...(b.ideas || [])],
              updatedAt: now,
            };
            dbService.saveBook(updated);
            return updated;
          }
          return b;
        });
        dbService.setCachedBooks(next);
        return next;
      });
      return newIdea;
    },
    []
  );

  const updateBookIdea = useCallback(
    async (
      bookId: string,
      ideaId: string,
      updates: Partial<Omit<BookIdea, 'id' | 'bookId' | 'createdAt'>>
    ) => {
      const now = Date.now();
      setBooks((prev) => {
        const next = prev.map((b) => {
          if (b.id === bookId) {
            const updatedIdeas = (b.ideas || []).map((i) =>
              i.id === ideaId ? { ...i, ...updates, updatedAt: now } : i
            );
            const updated = { ...b, ideas: updatedIdeas, updatedAt: now };
            dbService.saveBook(updated);
            return updated;
          }
          return b;
        });
        dbService.setCachedBooks(next);
        return next;
      });
    },
    []
  );

  const deleteBookIdea = useCallback(async (bookId: string, ideaId: string) => {
    const now = Date.now();
    setBooks((prev) => {
      const next = prev.map((b) => {
        if (b.id === bookId) {
          const updatedIdeas = (b.ideas || []).filter((i) => i.id !== ideaId);
          const updated = { ...b, ideas: updatedIdeas, updatedAt: now };
          dbService.saveBook(updated);
          return updated;
        }
        return b;
      });
      dbService.setCachedBooks(next);
      return next;
    });
  }, []);

  // --- Reading Sessions Handlers ---
  const addReadingSession = useCallback(
    async (
      bookId: string,
      sessionData: {
        date?: string;
        startPage: number;
        endPage: number;
        note?: string;
      }
    ) => {
      const now = Date.now();
      const pagesRead = Math.max(0, sessionData.endPage - sessionData.startPage);
      const date = sessionData.date || new Date().toISOString().split('T')[0];

      const newSession: ReadingSession = {
        id: `session-${now}-${Math.random().toString(36).substring(2, 6)}`,
        bookId,
        date,
        startPage: sessionData.startPage,
        endPage: sessionData.endPage,
        pagesRead,
        note: sessionData.note?.trim() || undefined,
        createdAt: now,
      };

      setBooks((prev) => {
        const next = prev.map((b) => {
          if (b.id === bookId) {
            const updated = {
              ...b,
              sessions: [newSession, ...(b.sessions || [])],
              currentPage: Math.max(b.currentPage || 0, sessionData.endPage),
              updatedAt: now,
            };
            dbService.saveBook(updated);
            return updated;
          }
          return b;
        });
        dbService.setCachedBooks(next);
        return next;
      });
      return newSession;
    },
    []
  );

  const deleteReadingSession = useCallback(
    async (bookId: string, sessionId: string) => {
      const now = Date.now();
      setBooks((prev) => {
        const next = prev.map((b) => {
          if (b.id === bookId) {
            const updatedSessions = (b.sessions || []).filter(
              (s) => s.id !== sessionId
            );
            const updated = { ...b, sessions: updatedSessions, updatedAt: now };
            dbService.saveBook(updated);
            return updated;
          }
          return b;
        });
        dbService.setCachedBooks(next);
        return next;
      });
    },
    []
  );

  const clearAllBooks = useCallback(async () => {
    setBooks([]);
    dbService.setCachedBooks([]);
    await dbService.clearAllBooks();
  }, []);

  return {
    books,
    isLoadingBooks,
    bookStats,
    createBook,
    updateBook,
    deleteBook,
    updateReadingProgress,
    addBookNote,
    updateBookNote,
    deleteBookNote,
    addBookIdea,
    updateBookIdea,
    deleteBookIdea,
    addReadingSession,
    deleteReadingSession,
    clearAllBooks,
  };
}

function notePageFormat(val?: string | number): string | undefined {
  if (val === undefined || val === null || val === '') return undefined;
  return String(val).trim();
}
