'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Save, Play, Eye, EyeOff, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import Link from 'next/link';
import type { Scenario } from '@/types/database';

export default function EditScenarioPage() {
  const params = useParams();
  const router = useRouter();
  const scenarioId = params.scenarioId as string;

  const [scenario, setScenario] = useState<Scenario | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    async function loadScenario() {
      try {
        const response = await fetch('/api/author/scenarios');
        if (response.ok) {
          const data = await response.json();
          const found = data.scenarios?.find((s: Scenario) => s.id === scenarioId);
          if (found) {
            setScenario(found);
          }
        }
      } catch (error) {
        console.error('Failed to load scenario:', error);
      }
      setIsLoading(false);
    }

    loadScenario();
  }, [scenarioId]);

  const handleSave = async () => {
    if (!scenario) return;

    setIsSaving(true);

    try {
      const response = await fetch('/api/author/scenarios', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(scenario),
      });

      if (!response.ok) {
        throw new Error('Save failed');
      }
    } catch (error) {
      console.error('Save error:', error);
      alert('Failed to save changes');
    } finally {
      setIsSaving(false);
    }
  };

  const handlePublish = async () => {
    if (!scenario) return;

    const newPublishState = !scenario.is_published;

    try {
      const response = await fetch('/api/author/scenarios', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: scenario.id,
          is_published: newPublishState,
          visibility: newPublishState ? 'public' : 'private',
        }),
      });

      if (response.ok) {
        setScenario({
          ...scenario,
          is_published: newPublishState,
          visibility: newPublishState ? 'public' : 'private',
        });
      }
    } catch (error) {
      console.error('Publish error:', error);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  if (!scenario) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground mb-4">Scenario not found</p>
        <Button onClick={() => router.push('/author')}>Back to Scenarios</Button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={() => router.push('/author')}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Scenarios
        </Button>
        <div className="flex gap-2">
          <Link href={`/play/${scenario.id}`}>
            <Button variant="outline">
              <Play className="w-4 h-4 mr-2" />
              Test
            </Button>
          </Link>
          <Button variant="outline" onClick={handlePublish}>
            {scenario.is_published ? (
              <>
                <EyeOff className="w-4 h-4 mr-2" />
                Unpublish
              </>
            ) : (
              <>
                <Eye className="w-4 h-4 mr-2" />
                Publish
              </>
            )}
          </Button>
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Save className="w-4 h-4 mr-2" />
            )}
            Save Changes
          </Button>
        </div>
      </div>

      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-3xl font-bold">{scenario.title}</h1>
          {scenario.is_published ? (
            <Badge>Published</Badge>
          ) : (
            <Badge variant="outline">Draft</Badge>
          )}
        </div>
        <p className="text-muted-foreground mt-1">{scenario.description}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Basic Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              value={scenario.title}
              onChange={(e) => setScenario({ ...scenario, title: e.target.value })}
            />
          </div>
          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={scenario.description || ''}
              onChange={(e) => setScenario({ ...scenario, description: e.target.value })}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Patient Profile</CardTitle>
          <CardDescription>
            {scenario.patient_config.name}, {scenario.patient_config.age} y/o{' '}
            {scenario.patient_config.gender}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Edit patient configuration coming in a future update.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Scoring Criteria ({scenario.scoring_criteria?.length || 0})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {scenario.scoring_criteria?.map((criterion) => (
              <div
                key={criterion.id}
                className="flex items-center justify-between p-2 bg-muted/50 rounded"
              >
                <span className="text-sm">{criterion.description}</span>
                <Badge variant="outline">{criterion.points} pts</Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>System Prompt</CardTitle>
        </CardHeader>
        <CardContent>
          <Textarea
            value={scenario.system_prompt}
            onChange={(e) => setScenario({ ...scenario, system_prompt: e.target.value })}
            rows={12}
            className="font-mono text-xs"
          />
        </CardContent>
      </Card>
    </div>
  );
}
