'use client';

import { useRouter } from 'next/navigation';
import {
  CheckCircle,
  XCircle,
  Trophy,
  RotateCcw,
  Home,
  Clock,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { OUTCOME_LABELS, OUTCOME_COLORS, SCORING_CATEGORIES } from '@/lib/utils/constants';
import type { GameResults } from '@/types/game';
import type { ScoringCriterion, SessionOutcome } from '@/types/database';

interface EndSessionModalProps {
  open: boolean;
  outcome: SessionOutcome;
  results: GameResults | null;
  criteria: ScoringCriterion[];
  scenarioId: string;
  onPlayAgain: () => void;
}

export function EndSessionModal({
  open,
  outcome,
  results,
  criteria,
  scenarioId,
  onPlayAgain,
}: EndSessionModalProps) {
  const router = useRouter();

  if (!results) {
    return (
      <Dialog open={open}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Calculating Results...</DialogTitle>
            <DialogDescription>
              Analyzing your conversation...
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <Dialog open={open}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-yellow-500" />
            Session Complete
          </DialogTitle>
          <DialogDescription className={cn(OUTCOME_COLORS[outcome])}>
            {OUTCOME_LABELS[outcome]}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Total Score */}
          <div className="text-center">
            <div className="text-5xl font-bold text-primary">
              {results.totalScore}
            </div>
            <p className="text-sm text-muted-foreground mt-1">Total Score</p>
          </div>

          <Separator />

          {/* Criteria Checklist */}
          <div>
            <h3 className="font-medium mb-3">Objectives</h3>
            <div className="space-y-2">
              {criteria.map((c) => {
                const met = results.criteriaMet.includes(c.id);
                const categoryConfig = SCORING_CATEGORIES[c.category];

                return (
                  <div
                    key={c.id}
                    className={cn(
                      'flex items-start gap-3 p-2 rounded-lg',
                      met ? 'bg-green-500/10' : 'bg-muted/50'
                    )}
                  >
                    {met ? (
                      <CheckCircle className="w-5 h-5 text-green-500 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-5 h-5 text-muted-foreground shrink-0 mt-0.5" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p
                        className={cn(
                          'text-sm',
                          met ? 'text-foreground' : 'text-muted-foreground'
                        )}
                      >
                        {c.description}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <span
                          className={cn(
                            'text-xs px-1.5 py-0.5 rounded',
                            categoryConfig.bgColor,
                            categoryConfig.color
                          )}
                        >
                          {categoryConfig.label}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {c.points} pts
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="text-sm text-muted-foreground mt-2">
              Criteria Score: {results.criteriaScore} pts
            </p>
          </div>

          <Separator />

          {/* Style Scores */}
          <div>
            <h3 className="font-medium mb-3">Communication Style</h3>
            <div className="grid grid-cols-2 gap-3">
              <StyleScoreBar label="Empathy" value={results.styleScores.empathy} />
              <StyleScoreBar
                label="Professionalism"
                value={results.styleScores.professionalism}
              />
              <StyleScoreBar
                label="De-escalation"
                value={results.styleScores.de_escalation}
              />
              <StyleScoreBar label="Clarity" value={results.styleScores.clarity} />
            </div>
          </div>

          <Separator />

          {/* AI Feedback */}
          <div>
            <h3 className="font-medium mb-2">Feedback</h3>
            <p className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-lg">
              {results.feedback}
            </p>
          </div>

          {/* Duration */}
          <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Clock className="w-4 h-4" />
            <span>Duration: {formatDuration(results.durationSeconds || 0)}</span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <Button variant="outline" className="flex-1" onClick={onPlayAgain}>
            <RotateCcw className="w-4 h-4 mr-2" />
            Play Again
          </Button>
          <Button
            className="flex-1"
            onClick={() => router.push('/dashboard')}
          >
            <Home className="w-4 h-4 mr-2" />
            Dashboard
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function StyleScoreBar({ label, value }: { label: string; value: number }) {
  const percent = (value / 10) * 100;

  return (
    <div>
      <div className="flex justify-between text-sm mb-1">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium">{value}/10</span>
      </div>
      <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
        <div
          className="h-full bg-primary transition-all"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
