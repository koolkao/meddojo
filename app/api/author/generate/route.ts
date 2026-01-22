import { NextRequest, NextResponse } from 'next/server';
import { openai } from '@/lib/openai/client';
import { createClient } from '@/lib/supabase/server';
import { LEARNING_OBJECTIVES } from '@/types/authoring';

export async function POST(req: NextRequest) {
  try {
    const { description, learningObjectiveIds, difficulty } = await req.json();

    if (!description) {
      return NextResponse.json(
        { error: 'Description is required' },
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

    // Get selected learning objectives
    const selectedObjectives = LEARNING_OBJECTIVES.filter((obj) =>
      learningObjectiveIds?.includes(obj.id)
    );

    const objectivesText =
      selectedObjectives.length > 0
        ? selectedObjectives
            .map(
              (obj) =>
                `- ${obj.label}: ${obj.description}\n  Suggested criteria: ${obj.suggestedCriteria.join('; ')}`
            )
            .join('\n')
        : 'No specific objectives selected - infer appropriate objectives from the scenario description.';

    const generationPrompt = `You are an expert medical educator creating a training scenario for healthcare providers.

USER'S SCENARIO DESCRIPTION:
${description}

LEARNING OBJECTIVES TO ADDRESS:
${objectivesText}

DIFFICULTY LEVEL: ${difficulty || 3}/5 (1=beginner, 5=expert)

Generate a complete training scenario. Respond with JSON only:

{
  "title": "Short, descriptive title (3-6 words)",
  "description": "1-2 sentence summary for scenario selection screen",
  "tags": ["relevant", "category", "tags"],
  "patient_config": {
    "name": "Realistic full name",
    "age": <number>,
    "gender": "male" or "female" or "nonbinary",
    "backstory": "2-3 paragraph detailed backstory including relevant history, circumstances leading to this visit, psychological factors, and social context. This is internal context, not shared with the learner.",
    "chief_complaint": "What the patient says when asked why they're here today",
    "hidden_agenda": "What the patient really wants or is hiding, that the clinician should ideally uncover",
    "personality": {
      "aggression": <1-10>,
      "manipulation": <1-10>,
      "anxiety": <1-10>,
      "trust_baseline": <1-10>
    },
    "appearance": {
      "description": "Brief visual description of how patient presents"
    }
  },
  "scoring_criteria": [
    {
      "id": "unique-kebab-case-id",
      "description": "What the clinician should do",
      "points": <5-25>,
      "detection_hint": "How AI can detect this was achieved in conversation",
      "category": "safety" or "clinical" or "communication" or "documentation"
    }
  ],
  "available_actions": [
    {
      "id": "action-id",
      "label": "Button label (short)",
      "type": "verbal" or "nonverbal",
      "description": "What this action represents",
      "prompt_text": "Text sent to patient AI when this action is taken"
    }
  ],
  "system_prompt": "Complete system prompt for the patient AI including character details, behavior guidelines, and response format instructions. Use {{backstory}}, {{chief_complaint}}, {{hidden_agenda}} as template variables that will be replaced."
}

REQUIREMENTS:
- Scoring criteria should total approximately 100 points
- Include 6-10 scoring criteria covering the learning objectives
- Include 6-10 available actions (mix of verbal and nonverbal)
- System prompt should be detailed enough for realistic roleplay
- Higher difficulty = more subtle cues, more complex dynamics, less cooperative patient
- Make the scenario realistic and educational
- Response must be valid JSON`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [{ role: 'user', content: generationPrompt }],
      max_tokens: 4000,
      temperature: 0.7,
    });

    const responseText = completion.choices[0]?.message?.content || '{}';

    // Parse JSON from response
    let scenario;
    try {
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      scenario = JSON.parse(jsonMatch?.[0] || '{}');
    } catch (e) {
      console.error('Failed to parse generated scenario:', e);
      return NextResponse.json(
        { error: 'Failed to parse generated scenario. Please try again.' },
        { status: 500 }
      );
    }

    // Add metadata
    scenario.difficulty = difficulty || 3;
    scenario.learning_objectives = learningObjectiveIds || [];
    scenario.timeout_seconds =
      difficulty <= 2 ? 480 : difficulty <= 4 ? 600 : 720;

    return NextResponse.json({
      success: true,
      scenario,
    });
  } catch (error) {
    console.error('Scenario generation error:', error);
    return NextResponse.json(
      { error: 'Failed to generate scenario' },
      { status: 500 }
    );
  }
}
