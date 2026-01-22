import type { Scenario, TranscriptMessage } from '@/types/database';

export function buildSystemPrompt(scenario: Scenario): string {
  const config = scenario.patient_config;

  let prompt = scenario.system_prompt;

  // Replace template variables
  prompt = prompt.replace(/\{\{backstory\}\}/g, config.backstory);
  prompt = prompt.replace(/\{\{chief_complaint\}\}/g, config.chief_complaint);
  prompt = prompt.replace(/\{\{hidden_agenda\}\}/g, config.hidden_agenda);
  prompt = prompt.replace(/\{\{name\}\}/g, config.name);
  prompt = prompt.replace(/\{\{age\}\}/g, String(config.age));
  prompt = prompt.replace(/\{\{gender\}\}/g, config.gender);

  return prompt;
}

export function buildMessages(
  systemPrompt: string,
  transcript: TranscriptMessage[],
  trustLevel: number
): { role: 'system' | 'user' | 'assistant'; content: string }[] {
  const messages: { role: 'system' | 'user' | 'assistant'; content: string }[] = [
    { role: 'system', content: systemPrompt },
    {
      role: 'system',
      content: `[Current trust level: ${(trustLevel * 10).toFixed(1)}/10. Adjust your openness and cooperation accordingly.]`,
    },
  ];

  for (const msg of transcript) {
    if (msg.role === 'clinician') {
      messages.push({ role: 'user', content: msg.content });
    } else if (msg.role === 'patient') {
      // Include the full response with emotion JSON for context
      let content = msg.content;
      if (msg.emotion && msg.gesture) {
        content += `\n\`\`\`json\n{"emotion": "${msg.emotion}", "intensity": 0.5, "gesture": "${msg.gesture}", "trust_delta": 0}\n\`\`\``;
      }
      messages.push({ role: 'assistant', content });
    }
  }

  return messages;
}

export function buildInitialGreeting(scenario: Scenario): string {
  const config = scenario.patient_config;
  return `*${config.name} sits down, looking ${config.appearance.description.toLowerCase()}*\n\n${config.chief_complaint}`;
}
