import Anthropic from '@anthropic-ai/sdk';
import { loadConfig, type Config } from './config.js';
import { runSql } from './run-sql-tool.js';
import { SYSTEM_PROMPT } from './system-prompt.js';

const RUN_SQL_TOOL: Anthropic.Tool = {
  name: 'runSql',
  description:
    'Read-only SQL SELECT lekérdezés futtatása a products katalóguson.',
  input_schema: {
    type: 'object',
    properties: {
      query: { type: 'string', description: 'A futtatandó SELECT lekérdezés.' },
    },
    required: ['query'],
  },
};

const MAX_TOOL_STEPS = 8;

export type ToolStep = {
  sql: string;
  result: string;
  isError: boolean;
};

export type AskAgentResult = {
  answer: string;
  systemPrompt: string;
  messages: Anthropic.MessageParam[];
  model: string;
  usage: { inputTokens: number; outputTokens: number };
  toolSteps: ToolStep[];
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
  const toolSteps: ToolStep[] = [];
  let inputTokens = 0;
  let outputTokens = 0;
  let modelUsed = config.model;

  for (let step = 0; step < MAX_TOOL_STEPS; step++) {
    const response = await client.messages.create({
      model: config.model,
      max_tokens: 1024,
      system: SYSTEM_PROMPT,
      tools: [RUN_SQL_TOOL],
      messages,
    });

    modelUsed = response.model;
    inputTokens += response.usage.input_tokens;
    outputTokens += response.usage.output_tokens;
    messages.push({ role: 'assistant', content: response.content });

    if (response.stop_reason !== 'tool_use') {
      const answer = response.content
        .filter((block): block is Anthropic.TextBlock => block.type === 'text')
        .map((block) => block.text)
        .join('\n');

      return {
        answer,
        systemPrompt: SYSTEM_PROMPT,
        messages,
        model: modelUsed,
        usage: { inputTokens, outputTokens },
        toolSteps,
      };
    }

    const toolUseBlocks = response.content.filter(
      (block): block is Anthropic.ToolUseBlock => block.type === 'tool_use',
    );
    const toolResults: Anthropic.ToolResultBlockParam[] = [];

    for (const toolUse of toolUseBlocks) {
      const outcome = await runSql(toolUse.input, config.databaseUrlReadonly);
      toolSteps.push({
        sql: outcome.sql,
        result: outcome.content,
        isError: outcome.isError,
      });
      toolResults.push({
        type: 'tool_result',
        tool_use_id: toolUse.id,
        content: outcome.content,
        is_error: outcome.isError,
      });
    }

    messages.push({ role: 'user', content: toolResults });
  }

  // Elfogyott a lépéskeret: egy végső, tool nélküli hívással kikényszerítjük a
  // természetes nyelvű összegzést az eddig összegyűjtött tool-eredményekből,
  // ahelyett hogy hiba nélkül a felhasználóra hagynánk a nyers adatokat.
  messages.push({
    role: 'user',
    content:
      'Ennyi próbálkozás után foglald össze természetes nyelven, amit eddig találtál — akkor is, ha nincs pontos találat.',
  });

  const finalResponse = await client.messages.create({
    model: config.model,
    max_tokens: 1024,
    system: SYSTEM_PROMPT,
    messages,
  });

  inputTokens += finalResponse.usage.input_tokens;
  outputTokens += finalResponse.usage.output_tokens;

  const answer = finalResponse.content
    .filter((block): block is Anthropic.TextBlock => block.type === 'text')
    .map((block) => block.text)
    .join('\n');

  return {
    answer,
    systemPrompt: SYSTEM_PROMPT,
    messages,
    model: finalResponse.model,
    usage: { inputTokens, outputTokens },
    toolSteps,
  };
}
