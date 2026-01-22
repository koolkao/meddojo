import Link from 'next/link';
import { Stethoscope, Play, Target, Users, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { APP_NAME, APP_DESCRIPTION } from '@/lib/utils/constants';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/20">
      {/* Header */}
      <header className="container mx-auto px-4 py-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Stethoscope className="w-8 h-8 text-primary" />
          <span className="text-xl font-bold">{APP_NAME}</span>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/login">
            <Button variant="ghost">Sign In</Button>
          </Link>
          <Link href="/signup">
            <Button>Get Started</Button>
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="container mx-auto px-4 py-20 text-center">
        <h1 className="text-4xl md:text-6xl font-bold tracking-tight max-w-3xl mx-auto">
          Master Difficult Patient Conversations
        </h1>
        <p className="text-xl text-muted-foreground mt-6 max-w-2xl mx-auto">
          {APP_DESCRIPTION}. Practice with AI-powered patients in realistic scenarios.
        </p>
        <div className="flex items-center justify-center gap-4 mt-10">
          <Link href="/signup">
            <Button size="lg" className="gap-2">
              <Play className="w-5 h-5" />
              Start Practicing
            </Button>
          </Link>
          <Link href="/login">
            <Button size="lg" variant="outline">
              Sign In
            </Button>
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="container mx-auto px-4 py-20">
        <div className="grid md:grid-cols-3 gap-8">
          <div className="text-center p-6">
            <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <Sparkles className="w-6 h-6 text-primary" />
            </div>
            <h3 className="text-lg font-semibold mb-2">AI-Powered Patients</h3>
            <p className="text-muted-foreground">
              Realistic conversations with patients that respond dynamically to your approach
            </p>
          </div>

          <div className="text-center p-6">
            <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <Target className="w-6 h-6 text-primary" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Objective Scoring</h3>
            <p className="text-muted-foreground">
              Get detailed feedback on clinical criteria and communication style
            </p>
          </div>

          <div className="text-center p-6">
            <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <Users className="w-6 h-6 text-primary" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Create Scenarios</h3>
            <p className="text-muted-foreground">
              Build custom scenarios for your team or institution with AI assistance
            </p>
          </div>
        </div>
      </section>

      {/* Scenarios Preview */}
      <section className="container mx-auto px-4 py-20">
        <h2 className="text-3xl font-bold text-center mb-12">Practice Scenarios</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
          {[
            {
              title: 'Drug-Seeking Patient',
              description: 'Navigate requests for early opioid refills',
              tags: ['Pain Management', 'Opioids'],
            },
            {
              title: 'Breaking Bad News',
              description: 'Deliver difficult diagnoses with compassion',
              tags: ['Communication', 'Empathy'],
              comingSoon: true,
            },
            {
              title: 'Borderline Personality',
              description: 'Manage splitting and emotional dysregulation',
              tags: ['Psychiatry', 'De-escalation'],
              comingSoon: true,
            },
          ].map((scenario, i) => (
            <div
              key={i}
              className={`p-6 rounded-xl border ${
                scenario.comingSoon ? 'opacity-60 border-dashed' : ''
              }`}
            >
              <h3 className="font-semibold mb-2">{scenario.title}</h3>
              <p className="text-sm text-muted-foreground mb-4">
                {scenario.description}
              </p>
              <div className="flex flex-wrap gap-2">
                {scenario.tags.map((tag) => (
                  <span
                    key={tag}
                    className="text-xs px-2 py-1 bg-muted rounded-full"
                  >
                    {tag}
                  </span>
                ))}
              </div>
              {scenario.comingSoon && (
                <p className="text-xs text-muted-foreground mt-4">Coming soon</p>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="container mx-auto px-4 py-20 text-center">
        <div className="bg-primary/5 rounded-2xl p-12 max-w-3xl mx-auto">
          <h2 className="text-2xl font-bold mb-4">Ready to improve your skills?</h2>
          <p className="text-muted-foreground mb-8">
            Join medical professionals practicing difficult conversations in a safe environment.
          </p>
          <Link href="/signup">
            <Button size="lg">Create Free Account</Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="container mx-auto px-4 py-8 border-t">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Stethoscope className="w-5 h-5" />
            <span>{APP_NAME}</span>
          </div>
          <p className="text-sm text-muted-foreground">
            Built for medical education
          </p>
        </div>
      </footer>
    </div>
  );
}
