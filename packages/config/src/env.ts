import { z } from 'zod';

const envSchema = z.object({
  NEXT_PUBLIC_API_URL: z
    .string()
    .url()
    .default('http://localhost:3001/api'),
  NEXT_PUBLIC_SOCKET_URL: z
    .string()
    .url()
    .default('http://localhost:3001'),
  NEXT_PUBLIC_APP_URL: z
    .string()
    .url()
    .default('http://localhost:3000'),
  NEXT_PUBLIC_ENVIRONMENT: z
    .enum(['development', 'production', 'test'])
    .default('development'),
  NEXT_PUBLIC_VERSION: z
    .string()
    .default('1.0.0'),
});

export type EnvConfig = z.infer<typeof envSchema>;

function parseEnv(): EnvConfig {
  const envVars = {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
    NEXT_PUBLIC_SOCKET_URL: process.env.NEXT_PUBLIC_SOCKET_URL,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_ENVIRONMENT: process.env.NEXT_PUBLIC_ENVIRONMENT,
    NEXT_PUBLIC_VERSION: process.env.NEXT_PUBLIC_VERSION,
  };

  const result = envSchema.safeParse(envVars);

  if (!result.success) {
    const errors = result.error.flatten().fieldErrors;
    const errorMessages = Object.entries(errors)
      .map(([key, msgs]) => `${key}: ${msgs?.join(', ')}`)
      .join('; ');

    if (typeof window === 'undefined') {
      throw new Error(`Environment validation failed: ${errorMessages}`);
    }

    console.warn(`Environment validation failed: ${errorMessages}`);
  }

  return result.success ? result.data : envSchema.parse({});
}

export const envConfig: EnvConfig = parseEnv();
