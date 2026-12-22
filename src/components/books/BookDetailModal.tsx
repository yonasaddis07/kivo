import React, { useState } from 'react';
import {
  Book,
  BookNote,
  BookIdea,
  BookStatus,
  BOOK_STATUSES,
  BOOK_COVER_GRADIENTS,
  normalizeBookCategory,
} from '../../types/book';
import {
  X,
  Edit3,
  Trash2,
  BookOpen,
  Star,
  StickyNote,
  Lightbulb,
  History,
  Plus,
  ArrowRight,
  FileText,
  Upload,
} from 'lucide-react';

interface BookDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  book: Book | null;
  onEdit: (book: Book) => void;
  onQuickProgress: (book: Book) => void;
  onReadPdf?: (book: Book) => void;
  onUploadPdf?: (bookId: string, file: File) => Promise<void> | void;
  onDelete: (id: string) => void;
  onUpdateStatus: (bookId: string, status: BookStatus) => void;
  onAddNote: (bookId: string, noteData: { title: string; content: string; page?: string | number }) => void;
  onUpdateNote: (bookId: string, noteId: string, updates: Partial<BookNote>) => void;
  onDeleteNote: (bookId: string, noteId: string) => void;
  onAddIdea: (bookId: string, ideaData: { title: string; content?: string; page?: string | number }) => void;
  onUpdateIdea: (bookId: string, ideaId: string, updates: Partial<BookIdea>) => void;
  onDeleteIdea: (bookId: string, ideaId: string) => void;
  onDeleteSession: (bookId: string, sessionId: string) => void;
  onConvertToTask: (book: Book, item: { type: 'note' | 'idea'; data: BookNote | BookIdea }) => void;
}

export const BookDetailModal: React.FC<BookDetailModalProps> = ({
  isOpen,
  onClose,
  book,
  onEdit,
  onQuickProgress,
  onReadPdf,
  onUploadPdf,
  onDelete,
  onUpdateStatus,
  onAddNote,
  onUpdateNote,
  onDeleteNote,
  onAddIdea,
  onUpdateIdea,
  onDeleteIdea,
  onDeleteSession,
  onConvertToTask,
}) => {
  const [activeTab, setActiveTab] = useState<'notes' | 'ideas' | 'sessions'>('notes');

  // Inline Note Form State
  const [isAddingNote, setIsAddingNote] = useState(false);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [notePage, setNotePage] = useState('');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);

  // Inline Idea Form State
  const [isAddingIdea, setIsAddingIdea] = useState(false);
  const [ideaTitle, setIdeaTitle] = useState('');
  const [ideaContent, setIdeaContent] = useState('');
  const [ideaPage, setIdeaPage] = useState('');
  const [editingIdeaId, setEditingIdeaId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!isOpen || !book) return null;

  const statusConfig = BOOK_STATUSES[book.status] || BOOK_STATUSES['want-to-read'];
  const gradientConf =
    BOOK_COVER_GRADIENTS.find((g) => g.id === book.coverColor) ||
    BOOK_COVER_GRADIENTS[0];

  const handleSaveNoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim()) return;

    if (editingNoteId) {
      onUpdateNote(book.id, editingNoteId, {
        title: noteTitle.trim(),
        content: noteContent.trim(),
        page: notePage.trim() || undefined,
      });
      setEditingNoteId(null);
    } else {
      onAddNote(book.id, {
        title: noteTitle.trim(),
        content: noteContent.trim(),
        page: notePage.trim() || undefined,
      });
    }

    setNoteTitle('');
    setNoteContent('');
    setNotePage('');
    setIsAddingNote(false);
  };

  const handleStartEditNote = (n: BookNote) => {
    setEditingNoteId(n.id);
    setNoteTitle(n.title);
    setNoteContent(n.content);
    setNotePage(n.page ? String(n.page) : '');
    setIsAddingNote(true);
  };

  const handleSaveIdeaSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ideaTitle.trim()) return;

    if (editingIdeaId) {
      onUpdateIdea(book.id, editingIdeaId, {
        title: ideaTitle.trim(),
        content: ideaContent.trim() || undefined,
        page: ideaPage.trim() || undefined,
      });
      setEditingIdeaId(null);
    } else {
      onAddIdea(book.id, {
        title: ideaTitle.trim(),
        content: ideaContent.trim() || undefined,
        page: ideaPage.trim() || undefined,
      });
    }

    setIdeaTitle('');
    setIdeaContent('');
    setIdeaPage('');
    setIsAddingIdea(false);
  };

  const handleStartEditIdea = (i: BookIdea) => {
    setEditingIdeaId(i.id);
    setIdeaTitle(i.title);
    setIdeaContent(i.content || '');
    setIdeaPage(i.page ? String(i.page) : '');
    setIsAddingIdea(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div
        className="relative w-full sm:max-w-3xl bg-white border border-slate-200 rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden m-0 sm:my-6 animate-in fade-in slide-in-from-bottom-6 sm:slide-in-from-bottom-0 sm:zoom-in-95 duration-150 flex flex-col max-h-[92vh] sm:max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Pull Handle */}
        <div className="sm:hidden w-12 h-1 bg-slate-300 rounded-full mx-auto my-2.5 shrink-0" />

        {/* Header Bar */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-3.5 border-b border-slate-100 bg-slate-50/80 shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Book Details
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-xl transition-colors cursor-pointer min-h-[36px] min-w-[36px] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Top Hero Section: Cover, Info & Quick Actions */}
          <div className="flex flex-col sm:flex-row gap-5 items-start">
            {/* Book Cover */}
            <div className="relative shrink-0 w-28 h-40 rounded-2xl overflow-hidden shadow-md border border-slate-200 bg-slate-100 flex items-center justify-center">
              {book.cover ? (
                <img
                  src={book.cover}
                  alt={book.title}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLElement).style.display = 'none';
                  }}
                />
              ) : null}

              <div
                className={`absolute inset-0 bg-gradient-to-br ${gradientConf.bg} p-3 flex flex-col justify-between text-white ${
                  book.cover ? '-z-10' : ''
                }`}
              >
                <div className="flex justify-between items-center opacity-80">
                  <span className="text-xs font-mono">📚</span>
                  <span className="text-[10px] font-semibold uppercase truncate max-w-[65px]">
                    {book.category || 'BOOK'}
                  </span>
                </div>
                <div className="my-auto text-center">
                  <p className="text-xs font-bold leading-tight line-clamp-3">
                    {book.title}
                  </p>
                  <p className="text-[10px] text-white/80 line-clamp-1 mt-1">
                    {book.author}
                  </p>
                </div>
                <div className="w-full h-1.5 bg-white/20 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-white rounded-full"
                    style={{ width: `${book.progress}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Book Info */}
            <div className="flex-1 min-w-0 space-y-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  {/* Status Dropdown */}
                  <select
                    value={book.status}
                    onChange={(e) => onUpdateStatus(book.id, e.target.value as BookStatus)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold border cursor-pointer focus:outline-none ${statusConfig.badgeBg} ${statusConfig.badgeText} ${statusConfig.badgeBorder}`}
                  >
                    {(Object.keys(BOOK_STATUSES) as BookStatus[]).map((s) => (
                      <option key={s} value={s}>
                        {BOOK_STATUSES[s].icon} {BOOK_STATUSES[s].label}
                      </option>
                    ))}
                  </select>

                  {/* Category Tag */}
          {normalizeBookCategory(book.category) && (
                    <span className="px-2 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
              #{normalizeBookCategory(book.category)}
                    </span>
                  )}

                  {/* Rating */}
                  {typeof book.rating === 'number' && book.rating > 0 && (
                    <div className="flex items-center gap-1 text-amber-500 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md text-xs font-bold">
                      <Star className="w-3.5 h-3.5 fill-amber-400" />
                      <span>{book.rating} / 5</span>
                    </div>
                  )}
                </div>

                <h2 className="text-xl font-bold text-slate-900 leading-tight">
                  {book.title}
                </h2>
                <p className="text-sm font-medium text-slate-600">
                  by {book.author}
                </p>
              </div>

              {/* Progress Bar & Page Stepper */}
              <div className="p-3 bg-slate-50 border border-slate-200/90 rounded-xl space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700 font-mono">
                    {book.totalPages
                      ? `Page ${book.currentPage || 0} of ${book.totalPages}`
                      : book.currentPage
                      ? `Page ${book.currentPage}`
                      : 'Not started'}
                  </span>
                  <span className="font-bold text-purple-700 font-mono">
                    {book.progress}%
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      book.status === 'finished'
                        ? 'bg-emerald-500'
                        : 'bg-gradient-to-r from-purple-500 to-indigo-600'
                    }`}
                    style={{ width: `${book.progress}%` }}
                  />
                </div>
              </div>

              {/* Action Toolbar */}
              <div className="flex items-center gap-2 flex-wrap pt-1">
                {book.hasPdf && onReadPdf ? (
                  <button
                    type="button"
                    onClick={() => onReadPdf(book)}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold glass-btn-primary rounded-xl transition-all cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Read PDF{book.currentPage ? ` (p. ${book.currentPage})` : ''}</span>
                  </button>
                ) : (
                  onUploadPdf && (
                    <label className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold glass-btn-primary rounded-xl transition-all cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload PDF</span>
                      <input
                        type="file"
                        accept="application/pdf,.pdf"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          e.target.value = '';
                          if (f) void onUploadPdf(book.id, f);
                        }}
                        className="hidden"
                      />
                    </label>
                  )
                )}

                <button
                  onClick={() => onQuickProgress(book)}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-xl shadow-2xs transition-all cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Update Progress</span>
                </button>

                <button
                  onClick={() => onEdit(book)}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition-colors cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5 text-slate-400" />
                  <span>Edit Details</span>
                </button>

                {confirmDelete ? (
                  <div className="flex items-center gap-1.5 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 rounded-xl px-2.5 py-1 animate-in fade-in duration-100 ml-auto">
                    <span className="text-xs font-bold text-rose-700 dark:text-rose-300">Delete?</span>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmDelete(false);
                        onClose();
                        onDelete(book.id);
                      }}
                      className="px-2.5 py-0.5 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-lg cursor-pointer"
                    >
                      Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="px-2 py-0.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-lg cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-xl transition-colors cursor-pointer ml-auto"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                    <span>Delete</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Description */}
          {book.description && (
            <div className="p-3.5 bg-slate-50/70 border border-slate-200 rounded-xl text-xs text-slate-700 leading-relaxed">
              <span className="font-semibold text-slate-900 block mb-1">
                About this book:
              </span>
              {book.description}
            </div>
          )}

          {/* Tab Navigation (Notes, Ideas, Reading Sessions) */}
          <div>
            <div className="flex items-center border-b border-slate-200 gap-1 pb-1">
              <button
                onClick={() => setActiveTab('notes')}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-t-xl text-xs font-bold transition-colors cursor-pointer ${
                  activeTab === 'notes'
                    ? 'border-b-2 border-purple-600 text-purple-700 bg-purple-50/50'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <StickyNote className="w-3.5 h-3.5" />
                <span>Reading Notes</span>
                <span className="px-1.5 py-0.2 text-[10px] font-mono rounded-full bg-slate-100 text-slate-700">
                  {book.notes?.length || 0}
                </span>
              </button>

              <button
                onClick={() => setActiveTab('ideas')}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-t-xl text-xs font-bold transition-colors cursor-pointer ${
                  activeTab === 'ideas'
                    ? 'border-b-2 border-purple-600 text-purple-700 bg-purple-50/50'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Lightbulb className="w-3.5 h-3.5" />
                <span>Book Ideas</span>
                <span className="px-1.5 py-0.2 text-[10px] font-mono rounded-full bg-slate-100 text-slate-700">
                  {book.ideas?.length || 0}
                </span>
              </button>

              <button
                onClick={() => setActiveTab('sessions')}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-t-xl text-xs font-bold transition-colors cursor-pointer ${
                  activeTab === 'sessions'
                    ? 'border-b-2 border-purple-600 text-purple-700 bg-purple-50/50'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <History className="w-3.5 h-3.5" />
                <span>Reading Sessions</span>
                <span className="px-1.5 py-0.2 text-[10px] font-mono rounded-full bg-slate-100 text-slate-700">
                  {book.sessions?.length || 0}
                </span>
              </button>
            </div>

            {/* TAB 1: READING NOTES */}
            {activeTab === 'notes' && (
              <div className="pt-4 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-slate-500">
                    Capture key quotes, chapter summaries, and insights.
                  </p>
                  {!isAddingNote && (
                    <button
                      onClick={() => {
                        setEditingNoteId(null);
                        setNoteTitle('');
                        setNoteContent('');
                        setNotePage('');
                        setIsAddingNote(true);
                      }}
                      className="flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-xl shadow-2xs transition-all cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Note</span>
                    </button>
                  )}
                </div>

                {/* Add / Edit Note Inline Box */}
                {isAddingNote && (
                  <form
                    onSubmit={handleSaveNoteSubmit}
                    className="p-4 bg-amber-50/60 border border-amber-200 rounded-xl space-y-3 animate-in fade-in duration-100"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                        <StickyNote className="w-3.5 h-3.5 text-amber-600" />
                        {editingNoteId ? 'Edit Note' : 'New Book Note'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsAddingNote(false)}
                        className="text-slate-400 hover:text-slate-600"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        required
                        autoFocus
                        value={noteTitle}
                        onChange={(e) => setNoteTitle(e.target.value)}
                        placeholder="Note title (e.g. Identity vs Goals)..."
                        className="sm:col-span-2 px-3 py-1.5 bg-white border border-amber-300 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-amber-500"
                      />
                      <input
                        type="text"
                        value={notePage}
                        onChange={(e) => setNotePage(e.target.value)}
                        placeholder="Page / Chapter (optional)"
                        className="px-3 py-1.5 bg-white border border-amber-300 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-amber-500"
                      />
                    </div>

                    <textarea
                      rows={3}
                      required
                      value={noteContent}
                      onChange={(e) => setNoteContent(e.target.value)}
                      placeholder="Note content and details..."
                      className="w-full px-3 py-2 bg-white border border-amber-300 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-amber-500 resize-y"
                    />

                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setIsAddingNote(false)}
                        className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-1.5 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 rounded-lg shadow-2xs"
                      >
                        {editingNoteId ? 'Save Note' : 'Add Note'}
                      </button>
                    </div>
                  </form>
                )}

                {/* Notes List */}
                {book.notes && book.notes.length > 0 ? (
                  <div className="space-y-2.5">
                    {book.notes.map((note) => (
                      <div
                        key={note.id}
                        className="p-3.5 bg-white border border-amber-200/80 rounded-xl shadow-2xs hover:shadow-xs transition-shadow space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2">
                              <h4 className="text-xs font-bold text-slate-900">
                                {note.title}
                              </h4>
                              {note.page && (
                                <span className="px-1.5 py-0.2 bg-amber-100 text-amber-900 border border-amber-200 rounded text-[10px] font-medium">
                                  p. {note.page}
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-slate-400">
                              {new Date(note.createdAt).toLocaleDateString()}
                            </p>
                          </div>

                          {/* Action Buttons for Note */}
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              onClick={() =>
                                onConvertToTask(book, { type: 'note', data: note })
                              }
                              title="Convert to Kanban Task"
                              className="flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-lg transition-colors cursor-pointer"
                            >
                              <span>Convert to Task</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>

                            <button
                              onClick={() => handleStartEditNote(note)}
                              className="p-1 text-slate-400 hover:text-slate-700 rounded hover:bg-slate-100"
                              title="Edit note"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>

                            <button
                              onClick={() => onDeleteNote(book.id, note.id)}
                              className="p-1 text-slate-400 hover:text-rose-600 rounded hover:bg-rose-50"
                              title="Delete note"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <p className="text-xs text-slate-700 whitespace-pre-wrap leading-relaxed">
                          {note.content}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  !isAddingNote && (
                    <div className="text-center py-8 border border-dashed border-slate-200 rounded-xl">
                      <p className="text-xs text-slate-500">No notes captured yet for this book.</p>
                      <button
                        onClick={() => setIsAddingNote(true)}
                        className="mt-2 text-xs font-semibold text-purple-700 hover:underline cursor-pointer"
                      >
                        + Add the first note
                      </button>
                    </div>
                  )
                )}
              </div>
            )}

            {/* TAB 2: BOOK IDEAS */}
            {activeTab === 'ideas' && (
              <div className="pt-4 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-slate-500">
                    Brainstorm practical ideas and systems inspired by this book.
                  </p>
                  {!isAddingIdea && (
                    <button
                      onClick={() => {
                        setEditingIdeaId(null);
                        setIdeaTitle('');
                        setIdeaContent('');
                        setIdeaPage('');
                        setIsAddingIdea(true);
                      }}
                      className="flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-xl shadow-2xs transition-all cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Idea</span>
                    </button>
                  )}
                </div>

                {/* Add / Edit Idea Inline Box */}
                {isAddingIdea && (
                  <form
                    onSubmit={handleSaveIdeaSubmit}
                    className="p-4 bg-purple-50/60 border border-purple-200 rounded-xl space-y-3 animate-in fade-in duration-100"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-purple-900 flex items-center gap-1.5">
                        <Lightbulb className="w-3.5 h-3.5 text-purple-600" />
                        {editingIdeaId ? 'Edit Idea' : 'New Book Idea'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsAddingIdea(false)}
                        className="text-slate-400 hover:text-slate-600"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        required
                        autoFocus
                        value={ideaTitle}
                        onChange={(e) => setIdeaTitle(e.target.value)}
                        placeholder="Idea title (e.g. Build habit streak system)..."
                        className="sm:col-span-2 px-3 py-1.5 bg-white border border-purple-300 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-purple-500"
                      />
                      <input
                        type="text"
                        value={ideaPage}
                        onChange={(e) => setIdeaPage(e.target.value)}
                        placeholder="Page / Reference"
                        className="px-3 py-1.5 bg-white border border-purple-300 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-purple-500"
                      />
                    </div>

                    <textarea
                      rows={2}
                      value={ideaContent}
                      onChange={(e) => setIdeaContent(e.target.value)}
                      placeholder="Describe the idea or implementation plan..."
                      className="w-full px-3 py-2 bg-white border border-purple-300 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-purple-500 resize-y"
                    />

                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setIsAddingIdea(false)}
                        className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-1.5 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-lg shadow-2xs"
                      >
                        {editingIdeaId ? 'Save Idea' : 'Add Idea'}
                      </button>
                    </div>
                  </form>
                )}

                {/* Ideas List */}
                {book.ideas && book.ideas.length > 0 ? (
                  <div className="space-y-2.5">
                    {book.ideas.map((idea) => (
                      <div
                        key={idea.id}
                        className="p-3.5 bg-white border border-purple-200/80 rounded-xl shadow-2xs hover:shadow-xs transition-shadow space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2">
                              <span className="text-purple-600">💡</span>
                              <h4 className="text-xs font-bold text-slate-900">
                                {idea.title}
                              </h4>
                              {idea.page && (
                                <span className="px-1.5 py-0.2 bg-purple-100 text-purple-900 border border-purple-200 rounded text-[10px] font-medium">
                                  p. {idea.page}
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-slate-400">
                              {new Date(idea.createdAt).toLocaleDateString()}
                            </p>
                          </div>

                          {/* Action Buttons for Idea */}
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              onClick={() =>
                                onConvertToTask(book, { type: 'idea', data: idea })
                              }
                              title="Convert to Kanban Task"
                              className="flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-lg transition-colors cursor-pointer"
                            >
                              <span>Convert to Task</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>

                            <button
                              onClick={() => handleStartEditIdea(idea)}
                              className="p-1 text-slate-400 hover:text-slate-700 rounded hover:bg-slate-100"
                              title="Edit idea"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>

                            <button
                              onClick={() => onDeleteIdea(book.id, idea.id)}
                              className="p-1 text-slate-400 hover:text-rose-600 rounded hover:bg-rose-50"
                              title="Delete idea"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {idea.content && (
                          <p className="text-xs text-slate-700 whitespace-pre-wrap leading-relaxed">
                            {idea.content}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  !isAddingIdea && (
                    <div className="text-center py-8 border border-dashed border-slate-200 rounded-xl">
                      <p className="text-xs text-slate-500">No ideas captured yet.</p>
                      <button
                        onClick={() => setIsAddingIdea(true)}
                        className="mt-2 text-xs font-semibold text-purple-700 hover:underline cursor-pointer"
                      >
                        + Add the first idea
                      </button>
                    </div>
                  )
                )}
              </div>
            )}

            {/* TAB 3: READING SESSIONS */}
            {activeTab === 'sessions' && (
              <div className="pt-4 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-slate-500">
                    Log of past reading sessions and pages read over time.
                  </p>
                  <button
                    onClick={() => onQuickProgress(book)}
                    className="flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-xl shadow-2xs transition-all cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Log Session</span>
                  </button>
                </div>

                {book.sessions && book.sessions.length > 0 ? (
                  <div className="space-y-2">
                    {book.sessions.map((session) => (
                      <div
                        key={session.id}
                        className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center font-bold font-mono text-xs">
                            +{session.pagesRead}
                          </div>
                          <div>
                            <div className="font-semibold text-slate-900 flex items-center gap-2">
                              <span>
                                Page {session.startPage} → Page {session.endPage}
                              </span>
                              <span className="text-[11px] text-slate-400 font-normal">
                                ({session.pagesRead} pages read)
                              </span>
                            </div>
                            {session.note && (
                              <p className="text-[11px] text-slate-600 mt-0.5">
                                Note: {session.note}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 text-slate-400">
                          <span className="text-[11px] font-medium text-slate-500">
                            {session.date}
                          </span>
                          <button
                            onClick={() => onDeleteSession(book.id, session.id)}
                            className="p-1 hover:text-rose-600 rounded transition-colors"
                            title="Delete session log"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 border border-dashed border-slate-200 rounded-xl">
                    <p className="text-xs text-slate-500">No reading sessions recorded yet.</p>
                    <button
                      onClick={() => onQuickProgress(book)}
                      className="mt-2 text-xs font-semibold text-purple-700 hover:underline cursor-pointer"
                    >
                      + Update progress & log your first session
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 border-t border-slate-100 bg-slate-50/70 flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200/80 rounded-xl transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
