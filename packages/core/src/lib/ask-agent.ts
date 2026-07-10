import Anthropic from '@anthropic-ai/sdk';
import { loadConfig, type Config } from './config.js';
import { SYSTEM_PROMPT } from './system-prompt.js';

export type AskAgentResult = {
  answer: string;
  systemPrompt: string;
  messages: Anthropic.MessageParam[];
  model: string;
  usage: { inputTokens: number; outputTokens: number };
};

export type AskAgentDeps = {
  client?: Anthropic;
  config?: Config;
};

export type AskAgent = (question: string) => Promise<AskAgentResult>;

export async function askAgent(
  question: string,
  deps: AskAgentDeps = {},
): Promise<AskAgentResult> {
  const config = deps.config ?? loadConfig();
  const client = deps.client ?? new Anthropic({ apiKey: config.apiKey });
  const messages: Anthropic.MessageParam[] = [
    { role: 'user', content: question },
  ];

  const response = await client.messages.create({
    model: config.model,
    max_tokens: 1024,
    system: SYSTEM_PROMPT,
    messages,
  });

  const answer = response.content
    .filter((block): block is Anthropic.TextBlock => block.type === 'text')
    .map((block) => block.text)
    .join('\n');

  return {
    answer,
    systemPrompt: SYSTEM_PROMPT,
    messages,
    model: response.model,
    usage: {
      inputTokens: response.usage.input_tokens,
      outputTokens: response.usage.output_tokens,
    },
  };
}
