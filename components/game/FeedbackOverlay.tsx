'use client';

import { useEffect, useState } from 'react';
import { CheckCircle, Heart, TrendingDown, TrendingUp } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useGameStore } from '@/lib/store/gameStore';
import { TRUST_PATIENT_LEAVES_THRESHOLD } from '@/lib/utils/constants';
import type { ScoringCriterion } from '@/types/database';

interface FeedbackOverlayProps {
  criteria: ScoringCriterion[];
}

interface Toast {
  id: string;
  message: string;
  type: 'success' | 'warning' | 'info';
}

export function FeedbackOverlay({ criteria }: FeedbackOverlayProps) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const criteriaMet = useGameStore((state) => state.criteriaMet);
  const trustLevel = useGameStore((state) => state.trustLevel);

  // Show toast when new criteria is met
  useEffect(() => {
    if (criteriaMet.length === 0) return;

    const latestCriterionId = criteriaMet[criteriaMet.length - 1];
    const criterion = criteria.find((c) => c.id === latestCriterionId);

    if (criterion) {
      const toast: Toast = {
        id: `criterion-${Date.now()}`,
        message: `+${criterion.points} pts: ${criterion.description}`,
        type: 'success',
      };

      setToasts((prev) => [...prev, toast]);

      // Remove toast after 3 seconds
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== toast.id));
      }, 3000);
    }
  }, [criteriaMet, criteria]);

  // Calculate trust status
  const trustPercent = Math.round(trustLevel * 100);
  const trustStatus =
    trustLevel < TRUST_PATIENT_LEAVES_THRESHOLD
      ? 'critical'
      : trustLevel < 0.3
      ? 'low'
      : trustLevel < 0.6
      ? 'neutral'
      : 'good';

  return (
    <div className="space-y-4">
      {/* Trust Indicator */}
      <div className="bg-card border rounded-lg p-4">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Heart
              className={cn(
                'w-4 h-4',
                trustStatus === 'critical' && 'text-red-500',
                trustStatus === 'low' && 'text-orange-500',
                trustStatus === 'neutral' && 'text-yellow-500',
                trustStatus === 'good' && 'text-green-500'
              )}
            />
            <span className="text-sm font-medium">Patient Trust</span>
          </div>
          <span
            className={cn(
              'text-sm font-bold',
              trustStatus === 'critical' && 'text-red-500',
              trustStatus === 'low' && 'text-orange-500',
              trustStatus === 'neutral' && 'text-yellow-500',
              trustStatus === 'good' && 'text-green-500'
            )}
          >
            {trustPercent}%
          </span>
        </div>
        <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
          <div
            className={cn(
              'h-full transition-all duration-500',
              trustStatus === 'critical' && 'bg-red-500',
              trustStatus === 'low' && 'bg-orange-500',
              trustStatus === 'neutral' && 'bg-yellow-500',
              trustStatus === 'good' && 'bg-green-500'
            )}
            style={{ width: `${trustPercent}%` }}
          />
        </div>
        {trustStatus === 'critical' && (
          <p className="text-xs text-red-500 mt-2 flex items-center gap-1">
            <TrendingDown className="w-3 h-3" />
            Patient may leave soon
          </p>
        )}
        {trustStatus === 'good' && (
          <p className="text-xs text-green-500 mt-2 flex items-center gap-1">
            <TrendingUp className="w-3 h-3" />
            Building rapport
          </p>
        )}
      </div>

      {/* Criteria Progress */}
      <div className="bg-card border rounded-lg p-4">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-medium">Progress</span>
          <span className="text-xs text-muted-foreground">
            {criteriaMet.length}/{criteria.length} objectives
          </span>
        </div>
        <div className="flex flex-wrap gap-1">
          {criteria.map((c) => (
            <div
              key={c.id}
              className={cn(
                'w-3 h-3 rounded-full transition-all',
                criteriaMet.includes(c.id)
                  ? 'bg-green-500'
                  : 'bg-muted'
              )}
              title={c.description}
            />
          ))}
        </div>
      </div>

      {/* Toast Notifications */}
      <div className="fixed bottom-4 right-4 space-y-2 z-50">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={cn(
              'flex items-center gap-2 px-4 py-3 rounded-lg shadow-lg animate-in slide-in-from-right-full',
              toast.type === 'success' && 'bg-green-500 text-white',
              toast.type === 'warning' && 'bg-yellow-500 text-black',
              toast.type === 'info' && 'bg-blue-500 text-white'
            )}
          >
            <CheckCircle className="w-4 h-4" />
            <span className="text-sm font-medium">{toast.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
