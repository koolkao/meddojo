import { NextRequest, NextResponse } from 'next/server';
import { openai } from '@/lib/openai/client';
import { createClient } from '@/lib/supabase/server';
import { buildSystemPrompt, buildMessages } from '@/lib/engine/promptBuilder';
import { parsePatientResponse } from '@/lib/engine/emotionParser';
import { OPENAI_MODEL, OPENAI_MAX_TOKENS, OPENAI_TEMPERATURE } from '@/lib/utils/constants';
import type { Scenario, TranscriptMessage } from '@/types/database';

export async function POST(req: NextRequest) {
  try {
    const { scenarioId, transcript, trustLevel, userMessage } = await req.json();

    if (!scenarioId || !userMessage) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    // Verify user is authenticated
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Fetch scenario
    const { data: scenario, error: scenarioError } = await supabase
      .from('scenarios')
      .select('*')
      .eq('id', scenarioId)
      .single();

    if (scenarioError || !scenario) {
      return NextResponse.json({ error: 'Scenario not found' }, { status: 404 });
    }

    // Build messages for OpenAI
    const typedScenario = scenario as unknown as Scenario;
    const systemPrompt = buildSystemPrompt(typedScenario);
    const messages = buildMessages(
      systemPrompt,
      transcript as TranscriptMessage[],
      trustLevel ?? 0.5
    );

    // Add the new user message
    messages.push({ role: 'user', content: userMessage });

    // Call OpenAI
    const completion = await openai.chat.completions.create({
      model: OPENAI_MODEL,
      messages,
      max_tokens: OPENAI_MAX_TOKENS,
      temperature: OPENAI_TEMPERATURE,
    });

    const rawResponse = completion.choices[0]?.message?.content || '';
    const parsed = parsePatientResponse(rawResponse);

    return NextResponse.json({
      success: true,
      response: parsed,
    });
  } catch (error) {
    console.error('Conversation error:', error);
    return NextResponse.json(
      { error: 'Failed to generate response' },
      { status: 500 }
    );
  }
}
