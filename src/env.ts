export interface Env {
  DB: D1Database;
  FILES: R2Bucket;
  FIREBASE_PROJECT_ID: string;
  FIREBASE_API_KEY: string;
  FIREBASE_AUTH_DOMAIN: string;
  CLAUDE_MODEL: string;
  DAILY_TOKEN_LIMIT: string;
  // Rahasia: diisi di dashboard Cloudflare (Variables and Secrets, tipe Secret)
  ALLOWED_EMAILS?: string;
  ANTHROPIC_API_KEY?: string;
  GOOGLE_TTS_API_KEY?: string; // opsional: suara AI untuk voice note dan narasi video
}
