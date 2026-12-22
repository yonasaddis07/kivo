import { useState, useEffect, useCallback, useRef } from 'react';
import type { WeeklyReview } from '../types/task';
import { dbService } from '../services/database';
import { triggerCompletionConfetti } from '../utils/helpers';
import { soundService } from '../services/sound';

const LOCAL_KEY = 'lomi_weekly_reviews_v1';

export function getIsoWeekKey(d = new Date()): string {
  const copy = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = copy.getUTCDay() || 7;
  copy.setUTCDate(copy.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(copy.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((copy.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${copy.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function readLocalReviews(): WeeklyReview[] {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function useWeeklyReviews() {
  const [reviews, setReviews] = useState<WeeklyReview[]>(readLocalReviews);
  const reviewsRef = useRef(reviews);
  reviewsRef.current = reviews;

  const commit = useCallback((next: WeeklyReview[]) => {
    const sorted = [...next].sort((a, b) => b.createdAt - a.createdAt);
    reviewsRef.current = sorted;
    setReviews(sorted);
    try {
      localStorage.setItem(LOCAL_KEY, JSON.stringify(sorted));
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    void (async () => {
      try {
        const stored = await dbService.getAllReviews();
        if (mounted && Array.isArray(stored)) {
          commit(stored);
        }
      } catch {
        /* fallback to local cache */
      }
    })();
    return () => {
      mounted = false;
    };
  }, [commit]);

  const saveWeeklyReview = useCallback(
    (input: {
      createdValue: string;
      wastedTime?: string;
      nextWeekFocus: string;
      completedTaskIds: string[];
    }) => {
      const now = Date.now();
      const weekKey = getIsoWeekKey();
      const existing = reviewsRef.current.find((r) => r.weekKey === weekKey);
      const review: WeeklyReview = {
        id: existing ? existing.id : crypto.randomUUID(),
        weekKey,
        createdValue: input.createdValue.trim(),
        wastedTime: (input.wastedTime || '').trim(),
        doMoreOf: '',
        doLessOf: '',
        stopDoing: '',
        nextWeekFocus: input.nextWeekFocus.trim(),
        completedTaskIds: input.completedTaskIds,
        createdAt: existing ? existing.createdAt : now,
        updatedAt: now,
      };
      const next = [review, ...reviewsRef.current.filter((r) => r.id !== review.id)];
      commit(next);
      void dbService.saveReview(review).catch(() => {});
      triggerCompletionConfetti();
      soundService.playCompletionChime();
      return review;
    },
    [commit]
  );

  const currentWeekKey = getIsoWeekKey();
  const hasReviewedThisWeek = reviews.some((r) => r.weekKey === currentWeekKey);

  return {
    reviews,
    currentWeekKey,
    hasReviewedThisWeek,
    saveWeeklyReview,
  };
}
