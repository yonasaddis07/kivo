import { createPortal } from 'react-dom';
import React, { useState, useEffect, useRef } from 'react';
import {
  GalleryItem,
  GalleryPlatform,
  GalleryCategory,
  GALLERY_CATEGORIES,
} from '../../types/gallery';
import { processImageFile, detectPlatformFromUrl } from '../../utils/imageCompressor';
import { X, Upload, Sparkles, Image as ImageIcon, Layers, Trash2 } from 'lucide-react';

interface BatchItem {
  id: string;
  dataUrl: string;
  caption: string;
  aspectRatio?: number;
}

interface GalleryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (params: {
    imageUrl: string;
    caption: string;
    notes?: string;
    sourceUrl?: string;
    platform?: GalleryPlatform;
    category?: GalleryCategory;
    tags?: string[];
    isFavorite?: boolean;
    aspectRatio?: number;
  }) => Promise<void>;
  onSaveBulk?: (
    items: Array<{
      imageUrl: string;
      caption: string;
      notes?: string;
      sourceUrl?: string;
      platform?: GalleryPlatform;
      category?: GalleryCategory;
      tags?: string[];
      isFavorite?: boolean;
      aspectRatio?: number;
    }>
  ) => Promise<void>;
  editingItem?: GalleryItem | null;
  initialPastedImage?: string | null;
}

export const GalleryModal: React.FC<GalleryModalProps> = ({
  isOpen,
  onClose,
  onSave,
  onSaveBulk,
  editingItem,
  initialPastedImage,
}) => {
  const [caption, setCaption] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [aspectRatio, setAspectRatio] = useState<number | undefined>(undefined);
  const [notes, setNotes] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [platform, setPlatform] = useState<GalleryPlatform>('instagram');
  const [category, setCategory] = useState<GalleryCategory>('aesthetic');
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [isFavorite, setIsFavorite] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStatus, setProcessingStatus] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'upload' | 'url'>('upload');
  const [dragOver, setDragOver] = useState(false);

  // Batch upload state for multi-file selection
  const [batchItems, setBatchItems] = useState<BatchItem[]>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync state on open/edit
  useEffect(() => {
    if (editingItem) {
      setCaption(editingItem.caption);
      setImageUrl(editingItem.imageUrl);
      setAspectRatio(editingItem.aspectRatio);
      setNotes(editingItem.notes || '');
      setSourceUrl(editingItem.sourceUrl || '');
      setPlatform(editingItem.platform);
      setCategory(editingItem.category);
      setTags(editingItem.tags || []);
      setIsFavorite(editingItem.isFavorite);
      setBatchItems([]);
    } else {
      setCaption('');
      setImageUrl(initialPastedImage || '');
      setAspectRatio(undefined);
      setNotes('');
      setSourceUrl('');
      setPlatform('upload');
      setCategory('aesthetic');
      setTags([]);
      setIsFavorite(false);
      setActiveTab('upload');
      setBatchItems([]);
    }
    setTagInput('');
    setProcessingStatus('');
  }, [editingItem, initialPastedImage, isOpen]);

  // Auto-detect platform when sourceUrl changes
  const handleSourceUrlChange = (url: string) => {
    setSourceUrl(url);
    if (!editingItem) {
      const detected = detectPlatformFromUrl(url);
      setPlatform(detected);
    }
  };

  const getCleanCaptionFromFile = (file: File) => {
    const cleanName = file.name
      .replace(/\.[^/.]+$/, '')
      .replace(/[-_]+/g, ' ')
      .trim();
    if (cleanName && !cleanName.match(/^(image|screenshot|img|photo|\d+)$/i)) {
      return cleanName.charAt(0).toUpperCase() + cleanName.slice(1);
    }
    return '';
  };

  // Process multiple or single files
  const handleFiles = async (files: FileList | File[]) => {
    const imageFiles = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (imageFiles.length === 0) return;

    setIsProcessing(true);

    if (imageFiles.length === 1 && !editingItem && batchItems.length === 0) {
      // Single file upload mode
      try {
        setProcessingStatus('Optimizing image...');
        const processed = await processImageFile(imageFiles[0]);
        setImageUrl(processed.dataUrl);
        setAspectRatio(processed.aspectRatio);
        if (!caption.trim()) {
          const autoCaption = getCleanCaptionFromFile(imageFiles[0]);
          if (autoCaption) setCaption(autoCaption);
        }
      } catch (err) {
        console.error('Failed to process image:', err);
      } finally {
        setIsProcessing(false);
        setProcessingStatus('');
      }
      return;
    }

    // Multiple files (batch upload mode)
    try {
      const newBatch: BatchItem[] = [];
      for (let i = 0; i < imageFiles.length; i++) {
        setProcessingStatus(`Processing image ${i + 1} of ${imageFiles.length}...`);
        try {
          const processed = await processImageFile(imageFiles[i]);
          const itemCaption =
            getCleanCaptionFromFile(imageFiles[i]) || `Inspiration ${batchItems.length + i + 1}`;
          newBatch.push({
            id: crypto.randomUUID(),
            dataUrl: processed.dataUrl,
            caption: itemCaption,
            aspectRatio: processed.aspectRatio,
          });
        } catch (e) {
          console.error('Error processing file:', imageFiles[i].name, e);
        }
      }
      setBatchItems((prev) => [...prev, ...newBatch]);
      setImageUrl('');
    } finally {
      setIsProcessing(false);
      setProcessingStatus('');
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFiles(e.target.files);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  };

  // Handle paste in modal
  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    const pastedFiles: File[] = [];
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        const file = items[i].getAsFile();
        if (file) pastedFiles.push(file);
      }
    }
    if (pastedFiles.length > 0) {
      e.preventDefault();
      handleFiles(pastedFiles);
    }
  };

  // Handle tag additions
  const handleAddTag = () => {
    const clean = tagInput.trim().replace(/^#/, '');
    if (clean && !tags.includes(clean)) {
      setTags([...tags, clean]);
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((t) => t !== tagToRemove));
  };

  // Submit batch
  const handleBatchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (batchItems.length === 0) return;

    setIsProcessing(true);
    setProcessingStatus(`Saving ${batchItems.length} images...`);

    try {
      const itemsToSave = batchItems.map((item) => ({
        imageUrl: item.dataUrl,
        caption: item.caption.trim() || 'Inspiration',
        notes: notes.trim() || undefined,
        sourceUrl: sourceUrl.trim() || undefined,
        platform: 'upload' as GalleryPlatform,
        category,
        tags,
        isFavorite,
        aspectRatio: item.aspectRatio,
      }));

      if (onSaveBulk) {
        await onSaveBulk(itemsToSave);
      } else {
        for (const item of itemsToSave) {
          await onSave(item);
        }
      }

      onClose();
    } catch (err) {
      console.error('Failed to save batch:', err);
    } finally {
      setIsProcessing(false);
      setProcessingStatus('');
    }
  };

  // Submit single item
  const handleSingleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageUrl || !caption.trim()) return;

    await onSave({
      imageUrl,
      caption: caption.trim(),
      notes: notes.trim() || undefined,
      sourceUrl: sourceUrl.trim() || undefined,
      platform,
      category,
      tags,
      isFavorite,
      aspectRatio,
    });

    onClose();
  };

  if (!isOpen) return null;

  const isBatchMode = batchItems.length > 0 && !editingItem;

  return createPortal(
    <div
      onClick={onClose}
      onPaste={handlePaste}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[calc(100dvh-2rem)] flex flex-col my-auto animate-in zoom-in-95 duration-200"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-pink-500 via-rose-500 to-amber-500 text-white flex items-center justify-center shadow-xs">
              {isBatchMode ? <Layers className="w-4 h-4" /> : <ImageIcon className="w-4 h-4" />}
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {editingItem
                  ? 'Edit Inspiration'
                  : isBatchMode
                  ? `Batch Upload (${batchItems.length} Photos)`
                  : 'Save Image to Gallery'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isBatchMode
                  ? 'All selected images will be added to your gallery'
                  : 'Save ideas from Instagram, Pinterest, or your photos'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body - Batch Mode */}
        {isBatchMode ? (
          <form onSubmit={handleBatchSubmit} className="p-6 space-y-4 min-h-0 overflow-y-auto overscroll-contain">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                {batchItems.length} Images Ready to Upload
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-xs font-semibold text-purple-600 hover:underline cursor-pointer"
                >
                  + Add More Photos
                </button>
                <span className="text-slate-300 dark:text-slate-700">•</span>
                <button
                  type="button"
                  onClick={() => setBatchItems([])}
                  className="text-xs text-rose-500 hover:underline cursor-pointer"
                >
                  Clear All
                </button>
              </div>
            </div>

            {/* Hidden multi-file input */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleFileInputChange}
              className="hidden"
            />

            {/* Batch Grid Preview */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-56 overflow-y-auto p-2 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-800">
              {batchItems.map((item, idx) => (
                <div
                  key={item.id}
                  className="relative group bg-white dark:bg-slate-800 rounded-xl p-1.5 border border-slate-200 dark:border-slate-700 flex flex-col gap-1"
                >
                  <div className="relative aspect-video rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-900">
                    <img src={item.dataUrl} alt={item.caption} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setBatchItems((prev) => prev.filter((_, i) => i !== idx))}
                      title="Remove"
                      className="absolute top-1 right-1 p-1 bg-black/60 text-white hover:bg-rose-600 rounded-md transition-colors"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={item.caption}
                    onChange={(e) => {
                      const newCaption = e.target.value;
                      setBatchItems((prev) =>
                        prev.map((b, i) => (i === idx ? { ...b, caption: newCaption } : b))
                      );
                    }}
                    placeholder="Caption..."
                    className="w-full px-1.5 py-0.5 text-[11px] bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-800 dark:text-slate-200"
                  />
                </div>
              ))}
            </div>

            {/* Common Category */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Category for all uploaded photos
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {(Object.keys(GALLERY_CATEGORIES) as GalleryCategory[]).map((catKey) => {
                  const cfg = GALLERY_CATEGORIES[catKey];
                  const isSel = category === catKey;
                  return (
                    <button
                      key={catKey}
                      type="button"
                      onClick={() => setCategory(catKey)}
                      className={`p-2 rounded-xl text-xs font-semibold border text-left transition-all flex items-center gap-1.5 cursor-pointer ${
                        isSel
                          ? 'border-purple-600 bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 ring-2 ring-purple-400/30 font-bold'
                          : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <span>{cfg.icon}</span>
                      <span className="truncate">{cfg.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Common Tags */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Common Tags
              </label>
              <div className="flex items-center gap-1.5 mb-1.5">
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddTag();
                    }
                  }}
                  placeholder="e.g. style, mood, photography"
                  className="flex-1 px-3 py-1.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:border-purple-500"
                />
                <button
                  type="button"
                  onClick={handleAddTag}
                  className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                >
                  Add
                </button>
              </div>

              {tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[11px] font-semibold bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800/60"
                    >
                      <span>#{tag}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(tag)}
                        className="text-purple-400 hover:text-purple-700 dark:hover:text-purple-200 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Optional Notes */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Notes (Optional)
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Notes or ideas about this batch..."
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:border-purple-500 resize-none"
              />
            </div>

            {/* Actions */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
              <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                {processingStatus || `${batchItems.length} photos ready`}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isProcessing || batchItems.length === 0}
                  className="px-5 py-2 text-xs font-bold text-white bg-gradient-to-r from-purple-600 via-pink-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 disabled:opacity-50 rounded-xl transition-all shadow-md cursor-pointer flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Upload All ({batchItems.length})</span>
                </button>
              </div>
            </div>
          </form>
        ) : (
          /* Single Item Form */
          <form onSubmit={handleSingleSubmit} className="p-6 space-y-4 min-h-0 overflow-y-auto overscroll-contain">
            {/* Image Picker / Dropzone */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <span>Inspiration Image</span>
                  <span className="text-rose-500">*</span>
                </label>

                {/* Source method toggle */}
                <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setActiveTab('upload')}
                    className={`px-2 py-0.5 rounded-md transition-all cursor-pointer ${
                      activeTab === 'upload'
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs font-bold'
                        : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                    }`}
                  >
                    Upload / Multi-Pick
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('url')}
                    className={`px-2 py-0.5 rounded-md transition-all cursor-pointer ${
                      activeTab === 'url'
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs font-bold'
                        : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                    }`}
                  >
                    Image URL
                  </button>
                </div>
              </div>

              {imageUrl ? (
                <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-950/5 group max-h-60 flex items-center justify-center">
                  <img
                    src={imageUrl}
                    alt={caption || 'Preview'}
                    className="max-h-60 w-auto object-contain rounded-xl"
                  />
                  <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3 py-1.5 bg-white text-slate-900 rounded-xl text-xs font-bold shadow-md hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                      Change Image
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setImageUrl('');
                        setAspectRatio(undefined);
                      }}
                      className="px-3 py-1.5 bg-rose-600 text-white rounded-xl text-xs font-bold shadow-md hover:bg-rose-700 transition-colors cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ) : activeTab === 'upload' ? (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${
                    dragOver
                      ? 'border-purple-500 bg-purple-50/50 dark:bg-purple-950/20'
                      : 'border-slate-200 dark:border-slate-800 hover:border-purple-400 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple={!editingItem}
                    onChange={handleFileInputChange}
                    className="hidden"
                  />
                  <div className="w-12 h-12 rounded-2xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center mx-auto mb-2">
                    {isProcessing ? (
                      <div className="w-5 h-5 border-2 border-purple-600 border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <Upload className="w-6 h-6 stroke-[2]" />
                    )}
                  </div>
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    {processingStatus ||
                      (isProcessing
                        ? 'Optimizing image...'
                        : 'Click to upload or drag & drop (select 1 or many photos)')}
                  </p>
                  <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
                    Select 1 or up to 50 photos at once • You can also press{' '}
                    <kbd className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded font-mono text-[10px]">
                      Ctrl+V
                    </kbd>{' '}
                    to paste
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  <input
                    type="url"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="Paste direct image link (https://...)"
                    className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:border-purple-500"
                  />
                </div>
              )}
            </div>

            {/* Caption (Title) */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Caption / Title <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="e.g. Minimalist Bedroom Decor"
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:border-purple-500"
              />
            </div>

            {/* Category */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Category
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {(Object.keys(GALLERY_CATEGORIES) as GalleryCategory[]).map((catKey) => {
                  const cfg = GALLERY_CATEGORIES[catKey];
                  const isSel = category === catKey;
                  return (
                    <button
                      key={catKey}
                      type="button"
                      onClick={() => setCategory(catKey)}
                      className={`p-2 rounded-xl text-xs font-semibold border text-left transition-all flex items-center gap-1.5 cursor-pointer ${
                        isSel
                          ? 'border-purple-600 bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 ring-2 ring-purple-400/30 font-bold'
                          : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <span>{cfg.icon}</span>
                      <span className="truncate">{cfg.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Source Link & Platform */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Source Link (Instagram / Pinterest / Web)
                </label>
                <input
                  type="url"
                  value={sourceUrl}
                  onChange={(e) => handleSourceUrlChange(e.target.value)}
                  placeholder="https://instagram.com/p/... or pinterest.com/pin/..."
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Platform
                </label>
                <select
                  value={platform}
                  onChange={(e) => setPlatform(e.target.value as GalleryPlatform)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-purple-500 cursor-pointer"
                >
                  <option value="instagram">📸 Instagram</option>
                  <option value="pinterest">📌 Pinterest</option>
                  <option value="upload">💾 Upload / Photo</option>
                  <option value="web">🌐 Web Page</option>
                </select>
              </div>
            </div>

            {/* Notes */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Notes & Reflections (Optional)
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="What caught your eye? Colors, vibe, outfit details..."
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:border-purple-500 resize-none"
              />
            </div>

            {/* Tags */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Tags (Press Enter to add)
              </label>
              <div className="flex items-center gap-1.5 mb-1.5">
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddTag();
                    }
                  }}
                  placeholder="Add tag and press Enter..."
                  className="flex-1 px-3 py-1.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:border-purple-500"
                />
                <button
                  type="button"
                  onClick={handleAddTag}
                  className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                >
                  Add
                </button>
              </div>

              {tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[11px] font-semibold bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800/60"
                    >
                      <span>#{tag}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(tag)}
                        className="text-purple-400 hover:text-purple-700 dark:hover:text-purple-200 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!imageUrl || !caption.trim()}
                className="px-5 py-2 text-xs font-bold text-white bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 disabled:opacity-50 rounded-xl transition-all shadow-xs cursor-pointer flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{editingItem ? 'Save Changes' : 'Save to Gallery'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body
  );
};
