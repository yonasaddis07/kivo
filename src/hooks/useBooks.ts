import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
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
import { getLocalDateString, triggerCompletionConfetti } from '../utils/helpers';

export function useBooks() {
  const [books, setBooks] = useState<Book[]>(() => dbService.getCachedBooks() || []);
  const [isLoadingBooks, setIsLoadingBooks] = useState<boolean>(() => !dbService.getCachedBooks());
  const booksRef = useRef(books);
  booksRef.current = books;

  const commitBooks = useCallback((next: Book[]) => {
    booksRef.current = next;
    setBooks(next);
    dbService.setCachedBooks(next);
  }, []);

  const persistBookUpdate = useCallback(async (
    bookId: string,
    updater: (book: Book) => Book
  ): Promise<Book | null> => {
    const current = booksRef.current.find((book) => book.id === bookId);
    if (!current) return null;
    const updated = updater(current);
    commitBooks(booksRef.current.map((book) => book.id === bookId ? updated : book));
    await dbService.saveBook(updated);
    return updated;
  }, [commitBooks]);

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
        const updatedDate = getLocalDateString(new Date(b.updatedAt));
        activityDates.add(updatedDate);
      }
    });

    const sortedDates = Array.from(activityDates).sort().reverse();
    let streakDays = 0;

    if (sortedDates.length > 0) {
      const today = new Date();
      const todayStr = getLocalDateString(today);

      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = getLocalDateString(yesterday);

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

      const existingOrders = booksRef.current
        .map((b) => b.order)
        .filter((value): value is number => typeof value === 'number');
      const nextOrder = existingOrders.length > 0 ? Math.min(...existingOrders) - 1 : 0;

      const newBook: Book = {
        id: crypto.randomUUID(),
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
        pinned: false,
        order: nextOrder,
        notes: [],
        ideas: [],
        sessions: [],
        createdAt: now,
        updatedAt: now,
      };

      commitBooks([newBook, ...booksRef.current]);
      await dbService.saveBook(newBook);

      if (finalStatus === 'finished') {
        triggerCompletionConfetti();
      }

      return newBook;
    },
    [commitBooks]
  );

  // Update Book
  const updateBook = useCallback(
    async (id: string, updates: Partial<Omit<Book, 'id' | 'createdAt'>>) => {
      const now = Date.now();
      const target = booksRef.current.find((book) => book.id === id);
      if (!target) return;
      const totalPages = updates.totalPages !== undefined ? updates.totalPages : target.totalPages;
      let currentPage = updates.currentPage !== undefined ? updates.currentPage : target.currentPage;
      let progress = updates.progress !== undefined
        ? updates.progress
        : calculateProgress(currentPage, totalPages, target.progress);
      let status = updates.status || target.status;
      const wasJustFinished = status === 'finished' && target.status !== 'finished'
        || Boolean(totalPages && typeof currentPage === 'number' && currentPage >= totalPages && target.status !== 'finished');

      if (updates.status === 'finished' && totalPages && (!currentPage || currentPage < totalPages)) {
        currentPage = totalPages;
        progress = 100;
      }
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
      commitBooks(booksRef.current.map((book) => book.id === id ? updated : book));
      await dbService.saveBook(updated);

      if (wasJustFinished) {
        triggerCompletionConfetti();
      }
    },
    [commitBooks]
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
      const target = booksRef.current.find((b) => b.id === bookId);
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
        const todayStr = getLocalDateString();
        const newSession: ReadingSession = {
          id: crypto.randomUUID(),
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

      commitBooks(booksRef.current.map((book) => book.id === bookId ? updatedBook : book));
      await dbService.saveBook(updatedBook);

      if (wasJustFinished) {
        triggerCompletionConfetti();
      }
    },
    [commitBooks]
  );

  // Delete Book
  const deleteBook = useCallback(async (id: string) => {
    commitBooks(booksRef.current.filter((book) => book.id !== id));
    await dbService.deleteBook(id);
  }, [commitBooks]);

  // Toggle Pin Book
  const togglePinBook = useCallback(async (id: string) => {
    await persistBookUpdate(id, (book) => ({
      ...book,
      pinned: !book.pinned,
    }));
  }, [persistBookUpdate]);

  // Reorder Books (drag-and-drop or move arrows)
  const reorderBooks = useCallback(
    async (sourceId: string, targetId: string, visibleOrderIds?: string[]) => {
      if (sourceId === targetId) return;
      const allBooks = booksRef.current;
      const bookById = new Map(allBooks.map((book) => [book.id, book]));
      const sourceBook = bookById.get(sourceId);
      const targetBook = bookById.get(targetId);
      if (!sourceBook || !targetBook) return;

      const baseIds = (visibleOrderIds && visibleOrderIds.length > 0
        ? visibleOrderIds.filter((id) => bookById.has(id))
        : allBooks.map((book) => book.id));

      const sourceIdx = baseIds.indexOf(sourceId);
      const targetIdx = baseIds.indexOf(targetId);
      if (sourceIdx === -1 || targetIdx === -1) return;

      const reorderedVisibleIds = [...baseIds];
      const [movedId] = reorderedVisibleIds.splice(sourceIdx, 1);
      reorderedVisibleIds.splice(targetIdx, 0, movedId);

      const visibleSet = new Set(reorderedVisibleIds);
      const remainingIds = allBooks
        .map((book) => book.id)
        .filter((id) => !visibleSet.has(id));
      const fullOrderedIds = [...reorderedVisibleIds, ...remainingIds];

      const targetPinned = Boolean(targetBook.pinned);
      const updatedBooks: Book[] = [];
      const changedBooks: Book[] = [];

      fullOrderedIds.forEach((id, index) => {
        const current = bookById.get(id);
        if (!current) return;
        const nextPinned = id === sourceId ? targetPinned : Boolean(current.pinned);
        if (current.order !== index || Boolean(current.pinned) !== nextPinned) {
          const updated: Book = {
            ...current,
            order: index,
            pinned: nextPinned,
          };
          updatedBooks.push(updated);
          changedBooks.push(updated);
        } else {
          updatedBooks.push(current);
        }
      });

      if (changedBooks.length === 0) return;
      commitBooks(updatedBooks);
      await dbService.saveBooksBulk(changedBooks);
    },
    [commitBooks]
  );

  // --- Book Notes Handlers ---
  const addBookNote = useCallback(
    async (
      bookId: string,
      noteData: { title: string; content: string; page?: string | number }
    ) => {
      const now = Date.now();
      const newNote: BookNote = {
        id: crypto.randomUUID(),
        bookId,
        title: noteData.title.trim(),
        content: noteData.content.trim(),
        page: notePageFormat(noteData.page),
        createdAt: now,
        updatedAt: now,
      };

      await persistBookUpdate(bookId, (book) => ({
        ...book,
        notes: [newNote, ...(book.notes || [])],
        updatedAt: now,
      }));
      return newNote;
    },
    [persistBookUpdate]
  );

  const updateBookNote = useCallback(
    async (
      bookId: string,
      noteId: string,
      updates: Partial<Omit<BookNote, 'id' | 'bookId' | 'createdAt'>>
    ) => {
      const now = Date.now();
      await persistBookUpdate(bookId, (book) => ({
        ...book,
        notes: (book.notes || []).map((note) =>
          note.id === noteId ? { ...note, ...updates, updatedAt: now } : note
        ),
        updatedAt: now,
      }));
    },
    [persistBookUpdate]
  );

  const deleteBookNote = useCallback(async (bookId: string, noteId: string) => {
    const now = Date.now();
    await persistBookUpdate(bookId, (book) => ({
      ...book,
      notes: (book.notes || []).filter((note) => note.id !== noteId),
      updatedAt: now,
    }));
  }, [persistBookUpdate]);

  // --- Book Ideas Handlers ---
  const addBookIdea = useCallback(
    async (
      bookId: string,
      ideaData: { title: string; content?: string; page?: string | number }
    ) => {
      const now = Date.now();
      const newIdea: BookIdea = {
        id: crypto.randomUUID(),
        bookId,
        title: ideaData.title.trim(),
        content: ideaData.content?.trim() || undefined,
        page: notePageFormat(ideaData.page),
        createdAt: now,
        updatedAt: now,
      };

      await persistBookUpdate(bookId, (book) => ({
        ...book,
        ideas: [newIdea, ...(book.ideas || [])],
        updatedAt: now,
      }));
      return newIdea;
    },
    [persistBookUpdate]
  );

  const updateBookIdea = useCallback(
    async (
      bookId: string,
      ideaId: string,
      updates: Partial<Omit<BookIdea, 'id' | 'bookId' | 'createdAt'>>
    ) => {
      const now = Date.now();
      await persistBookUpdate(bookId, (book) => ({
        ...book,
        ideas: (book.ideas || []).map((idea) =>
          idea.id === ideaId ? { ...idea, ...updates, updatedAt: now } : idea
        ),
        updatedAt: now,
      }));
    },
    [persistBookUpdate]
  );

  const deleteBookIdea = useCallback(async (bookId: string, ideaId: string) => {
    const now = Date.now();
    await persistBookUpdate(bookId, (book) => ({
      ...book,
      ideas: (book.ideas || []).filter((idea) => idea.id !== ideaId),
      updatedAt: now,
    }));
  }, [persistBookUpdate]);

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
      const date = sessionData.date || getLocalDateString();

      const newSession: ReadingSession = {
        id: crypto.randomUUID(),
        bookId,
        date,
        startPage: sessionData.startPage,
        endPage: sessionData.endPage,
        pagesRead,
        note: sessionData.note?.trim() || undefined,
        createdAt: now,
      };

      await persistBookUpdate(bookId, (book) => ({
        ...book,
        sessions: [newSession, ...(book.sessions || [])],
        currentPage: Math.max(book.currentPage || 0, sessionData.endPage),
        updatedAt: now,
      }));
      return newSession;
    },
    [persistBookUpdate]
  );

  const deleteReadingSession = useCallback(
    async (bookId: string, sessionId: string) => {
      const now = Date.now();
      await persistBookUpdate(bookId, (book) => ({
        ...book,
        sessions: (book.sessions || []).filter((session) => session.id !== sessionId),
        updatedAt: now,
      }));
    },
    [persistBookUpdate]
  );

  const clearAllBooks = useCallback(async () => {
    commitBooks([]);
    await dbService.clearAllBooks();
  }, [commitBooks]);

  return {
    books,
    isLoadingBooks,
    bookStats,
    createBook,
    updateBook,
    deleteBook,
    togglePinBook,
    reorderBooks,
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
