import { useState, useEffect, useCallback } from 'react';
import { WeeklyReview } from '../types/task';
import { dbService } from '../services/database';

export function useReviews() {
  const [reviews, setReviews] = useState<WeeklyReview[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Load reviews on mount
  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const data = await dbService.getAllReviews();
        if (mounted) {
          setReviews(data);
          setIsLoading(false);
        }
      } catch (err) {
        console.error('Failed to load reviews from IndexedDB:', err);
        if (mounted) setIsLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, []);

  const saveReview = useCallback(async (reviewData: Omit<WeeklyReview, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => {
    const now = Date.now();
    const reviewId = reviewData.id || `review-${reviewData.weekKey}`;
    const existing = reviews.find((r) => r.id === reviewId);

    const review: WeeklyReview = {
      id: reviewId,
      weekKey: reviewData.weekKey,
      createdValue: reviewData.createdValue.trim(),
      wastedTime: reviewData.wastedTime.trim(),
      doMoreOf: reviewData.doMoreOf.trim(),
      doLessOf: reviewData.doLessOf.trim(),
      stopDoing: reviewData.stopDoing.trim(),
      nextWeekFocus: reviewData.nextWeekFocus.trim(),
      completedTaskIds: reviewData.completedTaskIds || [],
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now,
    };

    setReviews((prev) => {
      const filtered = prev.filter((r) => r.id !== reviewId);
      const next = [review, ...filtered];
      return next;
    });

    await dbService.saveReview(review);
    return review;
  }, [reviews]);

  const deleteReview = useCallback(async (id: string) => {
    setReviews((prev) => prev.filter((r) => r.id !== id));
    await dbService.deleteReview(id);
  }, []);

  return {
    reviews,
    isLoading,
    saveReview,
    deleteReview,
  };
}
