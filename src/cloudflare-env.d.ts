import type {
  D1Database,
  R2Bucket,
} from "@cloudflare/workers-types";

declare global {
  interface CloudflareEnv {
    DB: D1Database;
    IMAGES_BUCKET: R2Bucket;
    APIMART_API_KEY: string;
    APIMART_BASE_URL?: string;
    APIMART_IMAGE_MODEL?: string;
    APIMART_SUGGESTION_MODEL?: string;
    R2_PUBLIC_BASE_URL?: string;
  }
}

export {};
