'use client';

import Link from 'next/link';
import { Play, Clock, Target } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { DIFFICULTY_LABELS } from '@/lib/utils/constants';
import type { Scenario } from '@/types/database';

// Import scenario data for MVP
import scenarioData from '@/data/scenarios/drug-seeking-patient.json';

export default function ScenariosPage() {
  // For MVP, we only have one scenario
  const scenarios: Scenario[] = [scenarioData as unknown as Scenario];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Scenarios</h1>
        <p className="text-muted-foreground mt-1">
          Browse available practice scenarios
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {scenarios.map((scenario) => (
          <Card key={scenario.id} className="flex flex-col">
            <CardHeader>
              <div className="flex items-start justify-between">
                <Badge variant="outline">
                  {DIFFICULTY_LABELS[scenario.difficulty as keyof typeof DIFFICULTY_LABELS]}
                </Badge>
              </div>
              <CardTitle className="mt-2">{scenario.title}</CardTitle>
              <CardDescription>{scenario.description}</CardDescription>
            </CardHeader>

            <CardContent className="flex-1">
              <div className="space-y-4">
                {/* Patient info */}
                <div>
                  <p className="text-sm font-medium">Patient</p>
                  <p className="text-sm text-muted-foreground">
                    {scenario.patient_config.name}, {scenario.patient_config.age} y/o{' '}
                    {scenario.patient_config.gender}
                  </p>
                </div>

                {/* Tags */}
                <div className="flex flex-wrap gap-2">
                  {scenario.tags.map((tag) => (
                    <Badge key={tag} variant="secondary" className="text-xs">
                      {tag}
                    </Badge>
                  ))}
                </div>

                {/* Meta */}
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    {Math.round(scenario.timeout_seconds / 60)} min
                  </span>
                  <span className="flex items-center gap-1">
                    <Target className="w-4 h-4" />
                    {scenario.scoring_criteria.length} objectives
                  </span>
                </div>
              </div>
            </CardContent>

            <div className="p-6 pt-0">
              <Link href={`/play/${scenario.id}`}>
                <Button className="w-full">
                  <Play className="w-4 h-4 mr-2" />
                  Start Practice
                </Button>
              </Link>
            </div>
          </Card>
        ))}

        {/* Coming soon placeholder */}
        <Card className="flex flex-col border-dashed">
          <CardContent className="flex-1 flex items-center justify-center py-12">
            <div className="text-center">
              <p className="text-muted-foreground mb-2">More scenarios coming soon</p>
              <p className="text-sm text-muted-foreground">
                Or create your own with the authoring tool
              </p>
              <Link href="/author/new">
                <Button variant="outline" className="mt-4">
                  Create Scenario
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
