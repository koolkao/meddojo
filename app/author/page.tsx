'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Plus, Edit, Trash2, Eye, EyeOff, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { createClient } from '@/lib/supabase/client';
import { DIFFICULTY_LABELS } from '@/lib/utils/constants';
import type { Scenario } from '@/types/database';

export default function AuthorPage() {
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadScenarios() {
      try {
        const response = await fetch('/api/author/scenarios');
        if (response.ok) {
          const data = await response.json();
          setScenarios(data.scenarios || []);
        }
      } catch (error) {
        console.error('Failed to load scenarios:', error);
      }
      setIsLoading(false);
    }

    loadScenarios();
  }, []);

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this scenario?')) return;

    try {
      const response = await fetch(`/api/author/scenarios?id=${id}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        setScenarios(scenarios.filter((s) => s.id !== id));
      }
    } catch (error) {
      console.error('Failed to delete scenario:', error);
    }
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">My Scenarios</h1>
          <p className="text-muted-foreground mt-1">
            Create and manage your training scenarios
          </p>
        </div>
        <Link href="/author/new">
          <Button>
            <Plus className="w-4 h-4 mr-2" />
            Create Scenario
          </Button>
        </Link>
      </div>

      {scenarios.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground mb-4">
              You haven't created any scenarios yet.
            </p>
            <Link href="/author/new">
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                Create Your First Scenario
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {scenarios.map((scenario) => (
            <Card key={scenario.id}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      {scenario.title}
                      {scenario.is_published ? (
                        <Badge variant="default" className="ml-2">
                          <Eye className="w-3 h-3 mr-1" />
                          Published
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="ml-2">
                          <EyeOff className="w-3 h-3 mr-1" />
                          Draft
                        </Badge>
                      )}
                    </CardTitle>
                    <CardDescription className="mt-1">
                      {scenario.description}
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link href={`/play/${scenario.id}`}>
                      <Button variant="ghost" size="icon">
                        <Play className="w-4 h-4" />
                      </Button>
                    </Link>
                    <Link href={`/author/${scenario.id}`}>
                      <Button variant="ghost" size="icon">
                        <Edit className="w-4 h-4" />
                      </Button>
                    </Link>
                    {!scenario.is_published && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(scenario.id)}
                      >
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap items-center gap-4 text-sm">
                  <Badge variant="outline">
                    {DIFFICULTY_LABELS[scenario.difficulty as keyof typeof DIFFICULTY_LABELS]}
                  </Badge>
                  <span className="text-muted-foreground">
                    {scenario.scoring_criteria?.length || 0} criteria
                  </span>
                  <span className="text-muted-foreground">
                    v{scenario.version}
                  </span>
                  {scenario.tags?.slice(0, 3).map((tag) => (
                    <Badge key={tag} variant="secondary" className="text-xs">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
