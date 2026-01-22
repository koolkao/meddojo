'use client';

import { useEffect } from 'react';
import { Clock, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useGameStore } from '@/lib/store/gameStore';
import { WARNING_TIME_SECONDS, CRITICAL_TIME_SECONDS } from '@/lib/utils/constants';

interface SessionTimerProps {
  onTimeout: () => void;
}

export function SessionTimer({ onTimeout }: SessionTimerProps) {
  const timeRemaining = useGameStore((state) => state.timeRemaining);
  const status = useGameStore((state) => state.status);
  const decrementTime = useGameStore((state) => state.decrementTime);

  // Timer effect
  useEffect(() => {
    if (status !== 'playing') return;

    const interval = setInterval(() => {
      decrementTime();
    }, 1000);

    return () => clearInterval(interval);
  }, [status, decrementTime]);

  // Timeout effect
  useEffect(() => {
    if (status === 'playing' && timeRemaining <= 0) {
      onTimeout();
    }
  }, [timeRemaining, status, onTimeout]);

  const minutes = Math.floor(timeRemaining / 60);
  const seconds = timeRemaining % 60;
  const formattedTime = `${minutes}:${seconds.toString().padStart(2, '0')}`;

  const isWarning = timeRemaining <= WARNING_TIME_SECONDS && timeRemaining > CRITICAL_TIME_SECONDS;
  const isCritical = timeRemaining <= CRITICAL_TIME_SECONDS;

  return (
    <div
      className={cn(
        'flex items-center gap-2 px-3 py-2 rounded-lg font-mono text-lg transition-all',
        isCritical && 'bg-red-500/10 text-red-500 animate-pulse',
        isWarning && !isCritical && 'bg-yellow-500/10 text-yellow-500',
        !isWarning && !isCritical && 'bg-muted text-foreground'
      )}
    >
      {isCritical ? (
        <AlertTriangle className="w-5 h-5" />
      ) : (
        <Clock className="w-5 h-5" />
      )}
      <span className="font-bold">{formattedTime}</span>
    </div>
  );
}
