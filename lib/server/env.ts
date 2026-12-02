import "server-only";

export const env = {
  adminPin: process.env.ADMIN_PIN || "",
  staffPin: process.env.STAFF_PIN || "",
  sessionSecret: process.env.SESSION_SECRET || process.env.ADMIN_PIN || "dev-secret",
  dayResetHour: Number(process.env.DAY_RESET_HOUR ?? 4),
  redisUrl: process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "",
  redisToken: process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "",
  blobToken: process.env.BLOB_READ_WRITE_TOKEN || "",
};
