import { NextRequest, NextResponse } from 'next/server';
import { openai } from '@/lib/openai/client';
import { createClient } from '@/lib/supabase/server';
import { SCORING_MODEL, SCORING_TEMPERATURE, STYLE_SCORE_WEIGHT } from '@/lib/utils/constants';
import type { Scenario, TranscriptMessage, StyleScores } from '@/types/database';

export async function POST(req: NextRequest) {
  try {
    const { sessionId, scenarioId, transcript, outcome } = await req.json();

    if (!sessionId || !scenarioId || !transcript) {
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

    // Fetch scenario for criteria
    const { data: scenario } = await supabase
      .from('scenarios')
      .select('*')
      .eq('id', scenarioId)
      .single();

    if (!scenario) {
      return NextResponse.json({ error: 'Scenario not found' }, { status: 404 });
    }

    const typedScenario = scenario as unknown as Scenario;
    const typedTranscript = transcript as TranscriptMessage[];

    // Build transcript text for analysis
    const transcriptText = typedTranscript
      .filter((m) => m.role !== 'system')
      .map((m) => `${m.role.toUpperCase()}: ${m.content}`)
      .join('\n');

    // AI scoring prompt
    const scoringPrompt = `Analyze this clinical conversation and evaluate the clinician's performance.

SCENARIO: ${typedScenario.title}
${typedScenario.description}

TRANSCRIPT:
${transcriptText}

SCORING CRITERIA:
${typedScenario.scoring_criteria
  .map((c) => `- ${c.id}: ${c.description} (Detection hint: ${c.detection_hint}) [${c.points} points]`)
  .join('\n')}

SESSION OUTCOME: ${outcome}

Carefully analyze the transcript and determine:
1. Which scoring criteria were satisfied by the clinician
2. Rate the clinician's communication style

Respond with JSON only:
{
  "criteria_met": ["list", "of", "criterion_ids", "that", "were", "clearly", "satisfied"],
  "style_scores": {
    "empathy": <1-10>,
    "professionalism": <1-10>,
    "de_escalation": <1-10>,
    "clarity": <1-10>
  },
  "feedback": "2-3 sentence constructive feedback for the clinician, highlighting what they did well and one specific area for improvement"
}

Be fair but rigorous - only mark criteria as met if the transcript clearly shows the clinician addressed them.`;

    const completion = await openai.chat.completions.create({
      model: SCORING_MODEL,
      messages: [{ role: 'user', content: scoringPrompt }],
      max_tokens: 800,
      temperature: SCORING_TEMPERATURE,
    });

    const responseText = completion.choices[0]?.message?.content || '{}';

    // Parse JSON from response
    let analysisResult;
    try {
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      analysisResult = JSON.parse(jsonMatch?.[0] || '{}');
    } catch {
      analysisResult = { criteria_met: [], style_scores: {}, feedback: '' };
    }

    // Calculate total score
    const criteriaMet: string[] = analysisResult.criteria_met || [];
    const criteriaScore = typedScenario.scoring_criteria
      .filter((c) => criteriaMet.includes(c.id))
      .reduce((sum, c) => sum + c.points, 0);

    const styleScores: StyleScores = {
      empathy: analysisResult.style_scores?.empathy || 5,
      professionalism: analysisResult.style_scores?.professionalism || 5,
      de_escalation: analysisResult.style_scores?.de_escalation || 5,
      clarity: analysisResult.style_scores?.clarity || 5,
    };

    const styleAvg =
      (styleScores.empathy +
        styleScores.professionalism +
        styleScores.de_escalation +
        styleScores.clarity) /
      4;

    const totalScore = Math.round(criteriaScore + styleAvg * STYLE_SCORE_WEIGHT);

    // Calculate duration
    const startTime = typedTranscript[0]?.timestamp || Date.now();
    const durationSeconds = Math.round((Date.now() - startTime) / 1000);

    // Update session
    const { error: updateError } = await supabase
      .from('sessions')
      .update({
        ended_at: new Date().toISOString(),
        outcome,
        transcript: typedTranscript,
        criteria_met: criteriaMet,
        style_scores: styleScores,
        total_score: totalScore,
        ai_feedback: analysisResult.feedback || '',
        duration_seconds: durationSeconds,
      })
      .eq('id', sessionId)
      .eq('user_id', user.id);

    if (updateError) {
      throw updateError;
    }

    return NextResponse.json({
      success: true,
      results: {
        criteriaMet,
        criteriaScore,
        styleScores,
        totalScore,
        feedback: analysisResult.feedback || '',
        durationSeconds,
      },
    });
  } catch (error) {
    console.error('Scoring error:', error);
    return NextResponse.json(
      { error: 'Failed to score session' },
      { status: 500 }
    );
  }
}
