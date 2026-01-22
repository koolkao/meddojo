'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Calendar, Clock, Trophy, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { createClient } from '@/lib/supabase/client';
import { OUTCOME_LABELS, OUTCOME_COLORS } from '@/lib/utils/constants';
import type { Session, SessionOutcome } from '@/types/database';

// Import scenario data for MVP
import scenarioData from '@/data/scenarios/drug-seeking-patient.json';

export default function HistoryPage() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadSessions() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();

      if (user) {
        const { data } = await supabase
          .from('sessions')
          .select('*')
          .eq('user_id', user.id)
          .order('started_at', { ascending: false });

        if (data) {
          setSessions(data as Session[]);
        }
      }

      setIsLoading(false);
    }

    loadSessions();
  }, []);

  const formatDuration = (seconds: number | null) => {
    if (!seconds) return '-';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Session History</h1>
        <p className="text-muted-foreground mt-1">
          Review your past practice sessions
        </p>
      </div>

      {sessions.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground mb-4">
              No sessions yet. Start practicing to see your history here.
            </p>
            <Link href={`/play/${scenarioData.id}`}>
              <Button>Start First Session</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {sessions.map((session) => (
            <Card key={session.id}>
              <CardContent className="py-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h3 className="font-medium">{scenarioData.title}</h3>
                    <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        {formatDate(session.started_at)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        {formatDuration(session.duration_seconds)}
                      </span>
                      {session.outcome && (
                        <Badge
                          variant="outline"
                          className={OUTCOME_COLORS[session.outcome as SessionOutcome]}
                        >
                          {OUTCOME_LABELS[session.outcome as SessionOutcome]}
                        </Badge>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    {session.total_score !== null ? (
                      <div className="flex items-center gap-2">
                        <Trophy className="w-5 h-5 text-yellow-500" />
                        <span className="text-2xl font-bold">{session.total_score}</span>
                      </div>
                    ) : (
                      <Badge variant="outline">Incomplete</Badge>
                    )}

                    <Link href={`/play/${session.scenario_id}`}>
                      <Button variant="outline" size="sm">
                        <RotateCcw className="w-4 h-4 mr-2" />
                        Play Again
                      </Button>
                    </Link>
                  </div>
                </div>

                {/* Feedback preview */}
                {session.ai_feedback && (
                  <div className="mt-4 p-3 bg-muted/50 rounded-lg">
                    <p className="text-sm text-muted-foreground">
                      {session.ai_feedback}
                    </p>
                  </div>
                )}

                {/* Criteria met */}
                {session.criteria_met && session.criteria_met.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {session.criteria_met.slice(0, 4).map((criterionId) => {
                      const criterion = scenarioData.scoring_criteria.find(
                        (c) => c.id === criterionId
                      );
                      return criterion ? (
                        <Badge key={criterionId} variant="secondary" className="text-xs">
                          {criterion.description.slice(0, 30)}...
                        </Badge>
                      ) : null;
                    })}
                    {session.criteria_met.length > 4 && (
                      <Badge variant="secondary" className="text-xs">
                        +{session.criteria_met.length - 4} more
                      </Badge>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
