import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { GalleryItem, GalleryStats, GalleryPlatform, GalleryCategory } from '../types/gallery';
import { dbService } from '../services/database';

export function useGallery(enabled = true) {
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [hasLoaded, setHasLoaded] = useState<boolean>(false);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  const commitItems = useCallback((next: GalleryItem[]) => {
    itemsRef.current = next;
    setItems(next);
  }, []);

  // Lazy load only when Gallery tab is visited (avoids multi-MB base64 parse on startup)
  useEffect(() => {
    if (!enabled || hasLoaded) return;
    let mounted = true;
    const load = async () => {
      try {
        const loaded = await dbService.getAllGalleryItems();
        if (mounted) {
          setItems(loaded);
          setHasLoaded(true);
          setIsLoading(false);
        }
      } catch (err) {
        console.error('Failed to load gallery items:', err);
        if (mounted) setIsLoading(false);
      }
    };

    void load();
    return () => {
      mounted = false;
    };
  }, [enabled, hasLoaded]);

  // Derived statistics (falls back to lightweight SQLite count before Gallery is opened)
  const stats: GalleryStats = useMemo(() => {
    if (!hasLoaded) {
      const cachedCount = dbService.getLastCounts()?.gallery ?? 0;
      return {
        total: cachedCount,
        favorites: 0,
        instagramCount: 0,
        pinterestCount: 0,
        uploadCount: cachedCount,
      };
    }
    const total = items.length;
    let favorites = 0;
    let instagramCount = 0;
    let pinterestCount = 0;
    let uploadCount = 0;

    for (const item of items) {
      if (item.isFavorite) favorites++;
      if (item.platform === 'instagram') instagramCount++;
      else if (item.platform === 'pinterest') pinterestCount++;
      else uploadCount++;
    }

    return {
      total,
      favorites,
      instagramCount,
      pinterestCount,
      uploadCount,
    };
  }, [items]);

  // Add Item
  const addItem = useCallback(
    async (params: {
      imageUrl: string;
      caption: string;
      notes?: string;
      sourceUrl?: string;
      platform?: GalleryPlatform;
      category?: GalleryCategory;
      tags?: string[];
      isFavorite?: boolean;
      aspectRatio?: number;
    }): Promise<GalleryItem> => {
      const now = Date.now();
      const newItem: GalleryItem = {
        id: crypto.randomUUID(),
        imageUrl: params.imageUrl,
        caption: params.caption.trim(),
        notes: params.notes?.trim() || undefined,
        sourceUrl: params.sourceUrl?.trim() || undefined,
        platform: params.platform || 'upload',
        category: params.category || 'general',
        tags: params.tags || [],
        isFavorite: params.isFavorite ?? false,
        aspectRatio: params.aspectRatio,
        createdAt: now,
        updatedAt: now,
      };

      const next = [newItem, ...itemsRef.current];
      commitItems(next);
      await dbService.saveGalleryItem(newItem);
      return newItem;
    },
    [commitItems]
  );

  // Add Multiple Items in bulk (e.g. uploading multiple photos at once)
  const addItemsBulk = useCallback(
    async (
      itemsParams: Array<{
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
    ): Promise<GalleryItem[]> => {
      const now = Date.now();
      const newItems: GalleryItem[] = itemsParams.map((params, index) => ({
        id: crypto.randomUUID(),
        imageUrl: params.imageUrl,
        caption: params.caption.trim() || `Inspiration ${index + 1}`,
        notes: params.notes?.trim() || undefined,
        sourceUrl: params.sourceUrl?.trim() || undefined,
        platform: params.platform || 'upload',
        category: params.category || 'general',
        tags: params.tags || [],
        isFavorite: params.isFavorite ?? false,
        aspectRatio: params.aspectRatio,
        createdAt: now + index,
        updatedAt: now + index,
      }));

      const reversedNew = [...newItems].reverse();
      const next = [...reversedNew, ...itemsRef.current];
      commitItems(next);
      await dbService.saveGalleryItemsBulk(newItems);
      return newItems;
    },
    [commitItems]
  );

  // Update Item (Moves to top as recently edited)
  const updateItem = useCallback(
    async (id: string, updates: Partial<Omit<GalleryItem, 'id' | 'createdAt'>>) => {
      const target = itemsRef.current.find((item) => item.id === id);
      if (!target) return;

      const updated: GalleryItem = {
        ...target,
        ...updates,
        updatedAt: Date.now(),
      };

      // Place edited item at the very top of the list
      const remaining = itemsRef.current.filter((item) => item.id !== id);
      const next = [updated, ...remaining];
      commitItems(next);
      await dbService.saveGalleryItem(updated);
    },
    [commitItems]
  );

  // Delete Item
  const deleteItem = useCallback(
    async (id: string) => {
      const next = itemsRef.current.filter((item) => item.id !== id);
      commitItems(next);
      await dbService.deleteGalleryItem(id);
    },
    [commitItems]
  );

  // Toggle favorite
  const toggleFavorite = useCallback(
    async (id: string) => {
      const target = itemsRef.current.find((item) => item.id === id);
      if (!target) return;

      const updated: GalleryItem = {
        ...target,
        isFavorite: !target.isFavorite,
        updatedAt: Date.now(),
      };

      const next = itemsRef.current.map((item) => (item.id === id ? updated : item));
      commitItems(next);
      await dbService.saveGalleryItem(updated);
    },
    [commitItems]
  );

  // Clear all items
  const clearAll = useCallback(async () => {
    setHasLoaded(true);
    commitItems([]);
    await dbService.clearAllGalleryItems();
  }, [commitItems]);

  return {
    items,
    stats,
    isLoading,
    addItem,
    addItemsBulk,
    updateItem,
    deleteItem,
    toggleFavorite,
    clearAll,
  };
}
