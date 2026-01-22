import { NextRequest, NextResponse } from 'next/server';
import { openai } from '@/lib/openai/client';
import { createClient } from '@/lib/supabase/server';
import type { RegenerateSection } from '@/types/authoring';

export async function POST(req: NextRequest) {
  try {
    const { section, currentScenario, guidance } = (await req.json()) as {
      section: RegenerateSection;
      currentScenario: Record<string, unknown>;
      guidance: string;
    };

    if (!section || !currentScenario || !guidance) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const sectionPrompts: Record<RegenerateSection, string> = {
      patient_config: `Regenerate ONLY the patient_config section. Return JSON with just the patient_config object.
Current patient_config:
${JSON.stringify(currentScenario.patient_config, null, 2)}`,

      scoring_criteria: `Regenerate ONLY the scoring_criteria array. Return JSON with just the scoring_criteria array.
Current scoring_criteria:
${JSON.stringify(currentScenario.scoring_criteria, null, 2)}`,

      available_actions: `Regenerate ONLY the available_actions array. Return JSON with just the available_actions array.
Current available_actions:
${JSON.stringify(currentScenario.available_actions, null, 2)}`,

      system_prompt: `Regenerate ONLY the system_prompt string. Return JSON with just {"system_prompt": "..."}.
Current system_prompt:
${currentScenario.system_prompt}`,
    };

    const regeneratePrompt = `You are helping refine a medical training scenario.

SCENARIO CONTEXT:
Title: ${currentScenario.title}
Description: ${currentScenario.description}
Difficulty: ${currentScenario.difficulty}/5

${sectionPrompts[section]}

USER'S GUIDANCE FOR CHANGES:
${guidance}

Generate the updated ${section} incorporating the user's feedback. Respond with valid JSON only.`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [{ role: 'user', content: regeneratePrompt }],
      max_tokens: 2000,
      temperature: 0.7,
    });

    const responseText = completion.choices[0]?.message?.content || '{}';

    let regeneratedSection;
    try {
      const jsonMatch = responseText.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
      regeneratedSection = JSON.parse(jsonMatch?.[0] || '{}');
    } catch (e) {
      console.error('Failed to parse regenerated section:', e);
      return NextResponse.json(
        { error: 'Failed to parse regenerated content' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      section,
      content: regeneratedSection,
    });
  } catch (error) {
    console.error('Regeneration error:', error);
    return NextResponse.json(
      { error: 'Failed to regenerate section' },
      { status: 500 }
    );
  }
}
