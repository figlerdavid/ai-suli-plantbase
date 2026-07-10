import { z } from 'zod';

const PLACEHOLDER_API_KEY = 'sk-ant-...';

const EnvSchema = z.object({
  ANTHROPIC_API_KEY: z
    .string()
    .min(1, 'ANTHROPIC_API_KEY hiányzik a környezeti változók közül')
    .refine((value) => value !== PLACEHOLDER_API_KEY, {
      message:
        'ANTHROPIC_API_KEY még a .env.example helyőrző értéke — állítsd be a valódi kulcsot',
    }),
  ANTHROPIC_MODEL: z.string().min(1).default('claude-sonnet-5'),
  DATABASE_URL_READONLY: z
    .string()
    .min(1, 'DATABASE_URL_READONLY hiányzik a környezeti változók közül'),
});

export type Config = {
  apiKey: string;
  model: string;
  databaseUrlReadonly: string;
};

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const parsed = EnvSchema.safeParse(env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((issue) => issue.message).join('; ');
    throw new Error(`Érvénytelen konfiguráció: ${issues}`);
  }
  return {
    apiKey: parsed.data.ANTHROPIC_API_KEY,
    model: parsed.data.ANTHROPIC_MODEL,
    databaseUrlReadonly: parsed.data.DATABASE_URL_READONLY,
  };
}
