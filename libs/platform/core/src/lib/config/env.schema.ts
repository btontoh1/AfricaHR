import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),

  // Owner/superuser connection, used only for running migrations (see prisma.config.ts).
  DATABASE_URL: z.string().url(),
  // Least-privilege runtime connection the app actually queries through, so Postgres
  // Row-Level Security applies (RLS is unconditionally bypassed by superusers and table
  // owners regardless of FORCE ROW LEVEL SECURITY — see RLS_CONVENTION.md).
  APP_DATABASE_URL: z.string().url(),

  REDIS_HOST: z.string().default('localhost'),
  REDIS_PORT: z.coerce.number().int().positive().default(6379),
  REDIS_PASSWORD: z.string().optional(),

  // S3-compatible object storage (MinIO locally, real S3/Spaces/R2 in prod)
  // for verification-document uploads — see libs/platform/storage.
  STORAGE_ENDPOINT: z.string().url().default('http://localhost:9000'),
  STORAGE_BUCKET: z.string().default('africahr-verification-docs'),
  STORAGE_ACCESS_KEY: z.string().default('africahr'),
  STORAGE_SECRET_KEY: z.string().default('africahr-storage-secret'),
  STORAGE_REGION: z.string().default('us-east-1'),
  // MinIO requires path-style URLs (http://host/bucket/key); real S3 uses
  // virtual-hosted style (http://bucket.host/key) and should set this false.
  // z.coerce.boolean() is a trap for a string env var: JS's Boolean("false")
  // is true (any non-empty string is truthy), so it would silently ignore
  // an explicit "false" - this enum+transform parses the literal text instead.
  STORAGE_FORCE_PATH_STYLE: z
    .enum(['true', 'false'])
    .default('true')
    .transform((value) => value === 'true'),

  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),

  JWT_ACCESS_SECRET: z.string().min(32).optional(),
  JWT_REFRESH_SECRET: z.string().min(32).optional(),

  // Real email delivery for the EMAIL notification channel. Optional -
  // when unset, NotificationsFeatureModule falls back to
  // LogNotificationDispatcher (logs instead of sending) rather than
  // failing to boot, so local/dev/CI environments never need a real key.
  SENDGRID_API_KEY: z.string().optional(),
  // .optional() alone only accepts a missing key (undefined) - an env file
  // with the line present but blank (SENDGRID_FROM_EMAIL=), which is how
  // Docker Compose represents "left unset" from an .env file, still hands
  // Zod an empty string, and .email() rejects that. Accept '' explicitly
  // so the documented "leave it blank" story above actually works.
  SENDGRID_FROM_EMAIL: z.union([z.string().email(), z.literal('')]).optional(),

  // AES-256 key (64-char hex = 32 bytes) for encrypting TOTP secrets at
  // rest. Optional at the env-schema level only so the Zod validator's
  // error message isn't the one doing the enforcement - MfaService derives
  // this at construction time (Nest instantiates providers eagerly), so a
  // missing/malformed key fails the whole app's boot with a clear error,
  // same posture as JWT_ACCESS_SECRET.
  MFA_ENCRYPTION_KEY: z.string().optional(),

  // Legacy single-account key, still the live production Ghana account's
  // secret - kept working as the GHS fallback (see
  // AppConfigService.paystackSecretKeysByCurrency) so an existing
  // deployment's .env.production doesn't need to change. Real payment
  // collection (billing/subscriptions) AND real payroll disbursement
  // (Paystack Transfers) for GHS use this unless PAYSTACK_SECRET_KEY_GHS
  // is set instead. Optional - when unset, PaystackClient/
  // PaystackTransferClient both fall back to a placeholder that logs
  // instead of calling the real API (same "optional at schema level,
  // enforced by the consuming service" posture as SENDGRID_API_KEY), so
  // local/dev/CI environments never need a real key.
  PAYSTACK_SECRET_KEY: z.string().optional(),

  // Paystack requires a separately registered business + local bank
  // account per country to settle in that country's currency, so "the
  // Paystack account for GHS" and "the Paystack account for NGN" are
  // genuinely different accounts/credentials, not one multi-currency
  // account - see PaystackClientRegistry/PaystackTransferClientRegistry.
  // Each is optional and independent: configuring NGN doesn't require
  // configuring KES, and an unconfigured currency simply falls back to
  // the same log-only placeholder as PAYSTACK_SECRET_KEY unset today.
  PAYSTACK_SECRET_KEY_GHS: z.string().optional(),
  PAYSTACK_SECRET_KEY_NGN: z.string().optional(),
  PAYSTACK_SECRET_KEY_KES: z.string().optional(),

  // Real SMS/WhatsApp delivery for payslip notifications (see
  // PlatformMessagingModule). Optional - when accountSid/authToken/smsFrom
  // aren't all set, the app falls back to LogMessagingDispatcher (logs
  // instead of sending) rather than failing to boot, same posture as
  // SENDGRID_API_KEY/PAYSTACK_SECRET_KEY above.
  TWILIO_ACCOUNT_SID: z.string().optional(),
  TWILIO_AUTH_TOKEN: z.string().optional(),
  // E.164 sender number for SMS, e.g. +18005551234.
  TWILIO_SMS_FROM: z.string().optional(),
  // E.164 sender number for WhatsApp (a number onboarded to Twilio's
  // WhatsApp sender, separate from the plain SMS number above). Optional
  // even when the other three Twilio vars are set - an SMS-only account is
  // valid, WhatsApp sends just fail per-attempt without this.
  TWILIO_WHATSAPP_FROM: z.string().optional(),
  // Twilio Content API template SID for the payslip-ready WhatsApp
  // message, pre-approved through Meta - WhatsApp cannot send free-form
  // outbound text outside a 24-hour window after the recipient last
  // messaged the business, so this is required for WhatsApp specifically
  // even when the other Twilio vars are set. Until the business has a
  // template approved and sets this, WhatsApp payslip sends are skipped
  // with a log line rather than attempting (and failing) a free-form send.
  TWILIO_WHATSAPP_PAYSLIP_TEMPLATE_SID: z.string().optional(),

  // Encrypts EmployeePaymentMethod's bank/mobile-money fields at rest
  // (see aes-gcm-cipher.ts and PaymentMethodService). Optional at the
  // schema level, but PaymentMethodService/PayRunService both derive it
  // eagerly at construction time, so the app fails to boot without it -
  // same posture as MFA_ENCRYPTION_KEY, and for the same reason: there's
  // no safe placeholder for "encrypt this bank account number" the way
  // there is for SendGrid/Paystack's log-only fallbacks.
  PAYMENT_METHOD_ENCRYPTION_KEY: z.string().optional(),

  // AES-256 key (64-char hex = 32 bytes) used as the HMAC key for
  // Employee.clockInPinLookupHash - a deterministic fingerprint of a
  // kiosk PIN that lets the app check "is this PIN already used by
  // another employee" without ever storing or recovering the PIN itself
  // (see hashPinForLookup). Optional at the schema level, but
  // AttendanceKioskService/EmployeeBulkImportService both derive it
  // eagerly at construction time, so the app fails to boot without it -
  // same posture as MFA_ENCRYPTION_KEY/PAYMENT_METHOD_ENCRYPTION_KEY.
  KIOSK_PIN_LOOKUP_SECRET: z.string().optional(),

  CORS_ORIGINS: z
    .string()
    .default('')
    .transform((value) =>
      value
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean),
    ),

  // Base URL of the web app, with no trailing slash - used to build
  // absolute links (e.g. a tenant's "/login/:slug" sign-in page) in
  // backend-generated content like emails, which have no request origin
  // of their own to infer it from.
  WEB_APP_URL: z.string().url().default('http://localhost:4200'),

  // Gates /api/docs (Swagger UI + its raw JSON/YAML document) behind HTTP
  // Basic Auth in production only - see main.ts. Optional at the schema
  // level: unset in production means the docs are disabled outright rather
  // than the app failing to boot, since they're a convenience, not a
  // requirement (unlike CORS_ORIGINS/JWT secrets above). Unused, and
  // Swagger stays open, in development/test.
  SWAGGER_BASIC_AUTH_USER: z.string().optional(),
  SWAGGER_BASIC_AUTH_PASSWORD: z.string().optional(),
});

export type EnvConfig = z.infer<typeof envSchema>;

export function validateEnv(raw: Record<string, unknown>): EnvConfig {
  const result = envSchema.safeParse(raw);

  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${issues}`);
  }

  return result.data;
}
