'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Play, Trophy, Clock, Target, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { createClient } from '@/lib/supabase/client';
import { DIFFICULTY_LABELS } from '@/lib/utils/constants';
import type { Session, Scenario, Profile } from '@/types/database';

// Import scenario data for MVP
import scenarioData from '@/data/scenarios/drug-seeking-patient.json';

interface DashboardStats {
  totalSessions: number;
  avgScore: number;
  bestScore: number;
  totalTime: number;
}

export default function DashboardPage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [recentSessions, setRecentSessions] = useState<Session[]>([]);
  const [stats, setStats] = useState<DashboardStats>({
    totalSessions: 0,
    avgScore: 0,
    bestScore: 0,
    totalTime: 0,
  });
  const [isLoading, setIsLoading] = useState(true);

  // For MVP, we use the local scenario
  const featuredScenario = scenarioData as unknown as Scenario;

  useEffect(() => {
    async function loadData() {
      const supabase = createClient();

      // Get user profile
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: profileData } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single();

        if (profileData) {
          setProfile(profileData as Profile);
        }

        // Get recent sessions
        const { data: sessionsData } = await supabase
          .from('sessions')
          .select('*')
          .eq('user_id', user.id)
          .order('started_at', { ascending: false })
          .limit(5);

        if (sessionsData) {
          setRecentSessions(sessionsData as Session[]);

          // Calculate stats
          const completedSessions = sessionsData.filter(s => s.total_score !== null);
          if (completedSessions.length > 0) {
            const scores = completedSessions.map(s => s.total_score || 0);
            const totalTime = completedSessions.reduce((sum, s) => sum + (s.duration_seconds || 0), 0);

            setStats({
              totalSessions: completedSessions.length,
              avgScore: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length),
              bestScore: Math.max(...scores),
              totalTime,
            });
          }
        }
      }

      setIsLoading(false);
    }

    loadData();
  }, []);

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Welcome */}
      <div>
        <h1 className="text-3xl font-bold">
          Welcome back{profile?.display_name ? `, ${profile.display_name}` : ''}
        </h1>
        <p className="text-muted-foreground mt-1">
          Ready to practice some difficult conversations?
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Target className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.totalSessions}</p>
                <p className="text-sm text-muted-foreground">Sessions</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-2 bg-green-500/10 rounded-lg">
                <Trophy className="w-5 h-5 text-green-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.bestScore}</p>
                <p className="text-sm text-muted-foreground">Best Score</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-2 bg-blue-500/10 rounded-lg">
                <Target className="w-5 h-5 text-blue-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.avgScore}</p>
                <p className="text-sm text-muted-foreground">Avg Score</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-2 bg-purple-500/10 rounded-lg">
                <Clock className="w-5 h-5 text-purple-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{formatTime(stats.totalTime)}</p>
                <p className="text-sm text-muted-foreground">Practice Time</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Featured Scenario */}
      <Card className="border-primary/20 bg-primary/5">
        <CardHeader>
          <div className="flex items-start justify-between">
            <div>
              <Badge className="mb-2">Featured Scenario</Badge>
              <CardTitle className="text-xl">{featuredScenario.title}</CardTitle>
              <CardDescription className="mt-1">
                {featuredScenario.description}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span>Difficulty:</span>
              <Badge variant="outline">
                {DIFFICULTY_LABELS[featuredScenario.difficulty as keyof typeof DIFFICULTY_LABELS]}
              </Badge>
            </div>
            <div className="flex flex-wrap gap-2">
              {featuredScenario.tags.slice(0, 3).map((tag) => (
                <Badge key={tag} variant="secondary">
                  {tag}
                </Badge>
              ))}
            </div>
          </div>
          <Link href={`/play/${featuredScenario.id}`}>
            <Button className="mt-4">
              <Play className="w-4 h-4 mr-2" />
              Start Practice
            </Button>
          </Link>
        </CardContent>
      </Card>

      {/* Recent Sessions */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold">Recent Sessions</h2>
          <Link href="/history">
            <Button variant="ghost" size="sm">
              View All
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </Link>
        </div>

        {recentSessions.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center">
              <p className="text-muted-foreground">
                No sessions yet. Start your first practice!
              </p>
              <Link href={`/play/${featuredScenario.id}`}>
                <Button className="mt-4">
                  <Play className="w-4 h-4 mr-2" />
                  Start Practice
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {recentSessions.map((session) => (
              <Card key={session.id}>
                <CardContent className="py-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">
                        {featuredScenario.title}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {new Date(session.started_at).toLocaleDateString()} -{' '}
                        {session.outcome || 'In Progress'}
                      </p>
                    </div>
                    <div className="text-right">
                      {session.total_score !== null ? (
                        <p className="text-2xl font-bold text-primary">
                          {session.total_score}
                        </p>
                      ) : (
                        <Badge variant="outline">In Progress</Badge>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
