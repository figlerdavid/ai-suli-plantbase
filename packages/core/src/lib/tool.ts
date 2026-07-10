import type Anthropic from '@anthropic-ai/sdk';

export type ToolOutcome = {
  content: string;
  isError: boolean;
};

export type Tool = {
  spec: Anthropic.Tool;
  run: (input: unknown) => Promise<ToolOutcome>;
};
