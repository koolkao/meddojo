'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Loader2,
  Sparkles,
  RefreshCw,
  Save,
  Play,
  Check,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Slider } from '@/components/ui/slider';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { LEARNING_OBJECTIVES, type GeneratedScenario } from '@/types/authoring';
import { DIFFICULTY_LABELS, SCORING_CATEGORIES } from '@/lib/utils/constants';

type Step = 'input' | 'generating' | 'review';

export default function NewScenarioPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>('input');

  // Input state
  const [description, setDescription] = useState('');
  const [selectedObjectives, setSelectedObjectives] = useState<string[]>([]);
  const [difficulty, setDifficulty] = useState(3);

  // Generated scenario
  const [scenario, setScenario] = useState<GeneratedScenario | null>(null);

  // Regenerate dialog
  const [regenerateSection, setRegenerateSection] = useState<string | null>(null);
  const [regenerateGuidance, setRegenerateGuidance] = useState('');
  const [isRegenerating, setIsRegenerating] = useState(false);

  // Saving
  const [isSaving, setIsSaving] = useState(false);

  const handleGenerate = async () => {
    setStep('generating');

    try {
      const response = await fetch('/api/author/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description,
          learningObjectiveIds: selectedObjectives,
          difficulty,
        }),
      });

      if (!response.ok) {
        throw new Error('Generation failed');
      }

      const data = await response.json();
      setScenario(data.scenario);
      setStep('review');
    } catch (error) {
      console.error('Generation error:', error);
      alert('Failed to generate scenario. Please try again.');
      setStep('input');
    }
  };

  const handleRegenerate = async () => {
    if (!regenerateSection || !regenerateGuidance || !scenario) return;

    setIsRegenerating(true);

    try {
      const response = await fetch('/api/author/regenerate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          section: regenerateSection,
          currentScenario: scenario,
          guidance: regenerateGuidance,
        }),
      });

      if (!response.ok) {
        throw new Error('Regeneration failed');
      }

      const data = await response.json();

      // Update the specific section
      setScenario({
        ...scenario,
        [data.section]: data.content,
      });

      setRegenerateSection(null);
      setRegenerateGuidance('');
    } catch (error) {
      console.error('Regeneration error:', error);
      alert('Failed to regenerate section. Please try again.');
    } finally {
      setIsRegenerating(false);
    }
  };

  const handleSave = async () => {
    if (!scenario) return;

    setIsSaving(true);

    try {
      const response = await fetch('/api/author/scenarios', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(scenario),
      });

      if (!response.ok) {
        throw new Error('Save failed');
      }

      const data = await response.json();
      router.push(`/author/${data.scenario.id}`);
    } catch (error) {
      console.error('Save error:', error);
      alert('Failed to save scenario. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const toggleObjective = (id: string) => {
    setSelectedObjectives((prev) =>
      prev.includes(id) ? prev.filter((o) => o !== id) : [...prev, id]
    );
  };

  // Step 1: Input
  if (step === 'input') {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <Button variant="ghost" onClick={() => router.push('/author')}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Scenarios
        </Button>

        <div>
          <h1 className="text-3xl font-bold">Create New Scenario</h1>
          <p className="text-muted-foreground mt-1">
            Describe your scenario and let AI generate the details
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Scenario Description</CardTitle>
            <CardDescription>
              Describe the clinical scenario you want to create. This can be a
              sentence, paragraph, or full case study.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Textarea
              placeholder="Example: A 45-year-old woman with fibromyalgia presents demanding a specific brand-name medication she saw advertised. She becomes defensive when alternatives are suggested and mentions that her previous doctor 'actually listened' to her."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={6}
              className="resize-none"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Learning Objectives</CardTitle>
            <CardDescription>
              What skills should learners practice? (optional - AI will infer if
              not selected)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {LEARNING_OBJECTIVES.map((obj) => (
                <div
                  key={obj.id}
                  className="flex items-start space-x-2 p-2 rounded-lg hover:bg-muted/50 cursor-pointer"
                  onClick={() => toggleObjective(obj.id)}
                >
                  <Checkbox
                    id={obj.id}
                    checked={selectedObjectives.includes(obj.id)}
                    onCheckedChange={() => toggleObjective(obj.id)}
                  />
                  <div className="grid gap-0.5 leading-none">
                    <label
                      htmlFor={obj.id}
                      className="text-sm font-medium cursor-pointer"
                    >
                      {obj.label}
                    </label>
                    <p className="text-xs text-muted-foreground">
                      {obj.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Difficulty Level</CardTitle>
            <CardDescription>
              Higher difficulty means more subtle cues and complex dynamics
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Slider
              value={[difficulty]}
              onValueChange={([v]) => setDifficulty(v)}
              min={1}
              max={5}
              step={1}
              className="w-full"
            />
            <div className="flex justify-between text-sm text-muted-foreground">
              {Object.entries(DIFFICULTY_LABELS).map(([level, label]) => (
                <span
                  key={level}
                  className={Number(level) === difficulty ? 'text-primary font-medium' : ''}
                >
                  {label}
                </span>
              ))}
            </div>
          </CardContent>
        </Card>

        <Button
          onClick={handleGenerate}
          disabled={!description.trim()}
          size="lg"
          className="w-full"
        >
          <Sparkles className="w-4 h-4 mr-2" />
          Generate Scenario
        </Button>
      </div>
    );
  }

  // Step 2: Generating
  if (step === 'generating') {
    return (
      <div className="max-w-xl mx-auto text-center py-20">
        <Loader2 className="w-12 h-12 animate-spin mx-auto mb-4 text-primary" />
        <h2 className="text-xl font-semibold mb-2">Generating Your Scenario</h2>
        <p className="text-muted-foreground">
          Creating patient profile, scoring criteria, and behavior guidelines...
        </p>
      </div>
    );
  }

  // Step 3: Review
  if (step === 'review' && scenario) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Button variant="ghost" onClick={() => setStep('input')}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Input
          </Button>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => router.push('/author')}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={isSaving}>
              {isSaving ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Save className="w-4 h-4 mr-2" />
              )}
              Save Scenario
            </Button>
          </div>
        </div>

        <div>
          <h1 className="text-3xl font-bold">Review Generated Scenario</h1>
          <p className="text-muted-foreground mt-1">
            Review and refine each section before saving
          </p>
        </div>

        {/* Title and Description */}
        <Card>
          <CardHeader>
            <CardTitle>{scenario.title}</CardTitle>
            <CardDescription>{scenario.description}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              <Badge variant="outline">
                {DIFFICULTY_LABELS[scenario.difficulty as keyof typeof DIFFICULTY_LABELS]}
              </Badge>
              {scenario.tags?.map((tag) => (
                <Badge key={tag} variant="secondary">
                  {tag}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Patient Profile */}
        <SectionCard
          title="Patient Profile"
          onRegenerate={() => setRegenerateSection('patient_config')}
        >
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label className="text-muted-foreground">Name</Label>
              <p className="font-medium">{scenario.patient_config.name}</p>
            </div>
            <div>
              <Label className="text-muted-foreground">Demographics</Label>
              <p className="font-medium">
                {scenario.patient_config.age} y/o {scenario.patient_config.gender}
              </p>
            </div>
          </div>

          <Separator className="my-4" />

          <div>
            <Label className="text-muted-foreground">Backstory</Label>
            <p className="text-sm mt-1">{scenario.patient_config.backstory}</p>
          </div>

          <div className="mt-4">
            <Label className="text-muted-foreground">Chief Complaint</Label>
            <p className="text-sm mt-1 italic">
              "{scenario.patient_config.chief_complaint}"
            </p>
          </div>

          <div className="mt-4">
            <Label className="text-muted-foreground">Hidden Agenda</Label>
            <p className="text-sm mt-1">{scenario.patient_config.hidden_agenda}</p>
          </div>

          <div className="mt-4">
            <Label className="text-muted-foreground">Personality</Label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-2">
              {Object.entries(scenario.patient_config.personality).map(([key, value]) => (
                <div key={key}>
                  <p className="text-xs text-muted-foreground capitalize">
                    {key.replace('_', ' ')}
                  </p>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary"
                        style={{ width: `${(value as number) * 10}%` }}
                      />
                    </div>
                    <span className="text-sm font-medium">{value as number}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </SectionCard>

        {/* Scoring Criteria */}
        <SectionCard
          title={`Scoring Criteria (${scenario.scoring_criteria?.length || 0})`}
          onRegenerate={() => setRegenerateSection('scoring_criteria')}
        >
          <div className="space-y-3">
            {scenario.scoring_criteria?.map((criterion) => (
              <div
                key={criterion.id}
                className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg"
              >
                <Check className="w-4 h-4 text-green-500 mt-0.5 shrink-0" />
                <div className="flex-1">
                  <p className="text-sm font-medium">{criterion.description}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge
                      variant="outline"
                      className={`text-xs ${SCORING_CATEGORIES[criterion.category]?.color}`}
                    >
                      {SCORING_CATEGORIES[criterion.category]?.label}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {criterion.points} pts
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>

        {/* Available Actions */}
        <SectionCard
          title={`Available Actions (${scenario.available_actions?.length || 0})`}
          onRegenerate={() => setRegenerateSection('available_actions')}
        >
          <div className="grid gap-2 md:grid-cols-2">
            {scenario.available_actions?.map((action) => (
              <div key={action.id} className="p-3 border rounded-lg">
                <div className="flex items-center gap-2 mb-1">
                  <Badge variant={action.type === 'verbal' ? 'default' : 'secondary'}>
                    {action.type}
                  </Badge>
                  <span className="text-sm font-medium">{action.label}</span>
                </div>
                <p className="text-xs text-muted-foreground">{action.description}</p>
              </div>
            ))}
          </div>
        </SectionCard>

        {/* System Prompt */}
        <SectionCard
          title="AI Behavior Prompt"
          onRegenerate={() => setRegenerateSection('system_prompt')}
        >
          <pre className="text-xs bg-muted p-4 rounded-lg overflow-x-auto whitespace-pre-wrap">
            {scenario.system_prompt}
          </pre>
        </SectionCard>

        {/* Regenerate Dialog */}
        <Dialog
          open={!!regenerateSection}
          onOpenChange={() => {
            setRegenerateSection(null);
            setRegenerateGuidance('');
          }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                Regenerate{' '}
                {regenerateSection?.replace('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase())}
              </DialogTitle>
              <DialogDescription>
                What changes would you like to make?
              </DialogDescription>
            </DialogHeader>
            <Textarea
              placeholder="Example: Make the patient more aggressive. Add a criterion about checking vital signs."
              value={regenerateGuidance}
              onChange={(e) => setRegenerateGuidance(e.target.value)}
              rows={4}
            />
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setRegenerateSection(null);
                  setRegenerateGuidance('');
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={handleRegenerate}
                disabled={!regenerateGuidance.trim() || isRegenerating}
              >
                {isRegenerating ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4 mr-2" />
                )}
                Regenerate
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  return null;
}

function SectionCard({
  title,
  children,
  onRegenerate,
}: {
  title: string;
  children: React.ReactNode;
  onRegenerate: () => void;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-lg">{title}</CardTitle>
        <Button variant="ghost" size="sm" onClick={onRegenerate}>
          <RefreshCw className="w-4 h-4 mr-2" />
          Regenerate
        </Button>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}
