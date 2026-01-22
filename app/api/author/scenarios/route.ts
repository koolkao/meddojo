import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// Get user's scenarios
export async function GET(req: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const includePublic = searchParams.get('includePublic') === 'true';

    let query = supabase
      .from('scenarios')
      .select('*')
      .order('created_at', { ascending: false });

    if (includePublic) {
      query = query.or(`author_id.eq.${user.id},and(is_published.eq.true,visibility.eq.public)`);
    } else {
      query = query.eq('author_id', user.id);
    }

    const { data: scenarios, error } = await query;

    if (error) {
      throw error;
    }

    return NextResponse.json({ success: true, scenarios });
  } catch (error) {
    console.error('Scenario fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch scenarios' },
      { status: 500 }
    );
  }
}

// Create new scenario
export async function POST(req: NextRequest) {
  try {
    const scenarioData = await req.json();

    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Validate required fields
    if (!scenarioData.title || !scenarioData.patient_config || !scenarioData.system_prompt) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const { data: scenario, error } = await supabase
      .from('scenarios')
      .insert({
        author_id: user.id,
        title: scenarioData.title,
        description: scenarioData.description,
        patient_config: scenarioData.patient_config,
        system_prompt: scenarioData.system_prompt,
        scoring_criteria: scenarioData.scoring_criteria || [],
        available_actions: scenarioData.available_actions || [],
        timeout_seconds: scenarioData.timeout_seconds || 600,
        difficulty: scenarioData.difficulty || 3,
        tags: scenarioData.tags || [],
        learning_objectives: scenarioData.learning_objectives || [],
        is_published: false,
        visibility: 'private',
        version: 1,
      })
      .select()
      .single();

    if (error) {
      throw error;
    }

    return NextResponse.json({ success: true, scenario });
  } catch (error) {
    console.error('Scenario creation error:', error);
    return NextResponse.json(
      { error: 'Failed to create scenario' },
      { status: 500 }
    );
  }
}

// Update scenario
export async function PATCH(req: NextRequest) {
  try {
    const { id, ...updates } = await req.json();

    if (!id) {
      return NextResponse.json(
        { error: 'Scenario ID is required' },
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

    // Only allow updating certain fields
    const allowedFields = [
      'title',
      'description',
      'patient_config',
      'system_prompt',
      'scoring_criteria',
      'available_actions',
      'timeout_seconds',
      'difficulty',
      'tags',
      'learning_objectives',
      'is_published',
      'visibility',
    ];

    const sanitizedUpdates: Record<string, unknown> = {};
    for (const field of allowedFields) {
      if (field in updates) {
        sanitizedUpdates[field] = updates[field];
      }
    }

    const { data: scenario, error } = await supabase
      .from('scenarios')
      .update(sanitizedUpdates)
      .eq('id', id)
      .eq('author_id', user.id)
      .select()
      .single();

    if (error) {
      throw error;
    }

    return NextResponse.json({ success: true, scenario });
  } catch (error) {
    console.error('Scenario update error:', error);
    return NextResponse.json(
      { error: 'Failed to update scenario' },
      { status: 500 }
    );
  }
}

// Delete scenario
export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { error: 'Scenario ID is required' },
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

    const { error } = await supabase
      .from('scenarios')
      .delete()
      .eq('id', id)
      .eq('author_id', user.id)
      .eq('is_published', false); // Can only delete unpublished scenarios

    if (error) {
      throw error;
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Scenario deletion error:', error);
    return NextResponse.json(
      { error: 'Failed to delete scenario' },
      { status: 500 }
    );
  }
}
