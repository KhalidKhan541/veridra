import { z } from "zod";
import { Logger } from "@/utils/logger";

const logger = new Logger("Config:Env");

const envSchema = z.object({
  NODE_ENV: z.string().default("development"),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  VERIDRA_DATA_DIR: z.string().optional(),
  VERIDRA_DEFAULT_MODEL: z.string().default("veridra-mock-v1"),
  VERIDRA_TARGET_API_KEY: z.string().optional(),
  OPENAI_API_KEY: z.string().optional(),
  OPENAI_BASE_URL: z.string().url().default("https://api.openai.com/v1"),
});

const rawEnv = {
  NODE_ENV: process.env.NODE_ENV,
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  VERIDRA_DATA_DIR: process.env.VERIDRA_DATA_DIR,
  VERIDRA_DEFAULT_MODEL: process.env.VERIDRA_DEFAULT_MODEL,
  VERIDRA_TARGET_API_KEY: process.env.VERIDRA_TARGET_API_KEY,
  OPENAI_API_KEY: process.env.OPENAI_API_KEY,
  OPENAI_BASE_URL: process.env.OPENAI_BASE_URL,
};

const parsed = envSchema.safeParse(rawEnv);

if (!parsed.success) {
  logger.warn("Invalid environment variables, using defaults", {
    issues: parsed.error.issues.map((issue) => issue.path.join(".")),
  });
}

/** Validated configuration with safe defaults so the app runs without a .env file. */
export const env = parsed.success ? parsed.data : envSchema.parse({});
