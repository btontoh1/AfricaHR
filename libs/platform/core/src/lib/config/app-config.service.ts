import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EnvConfig } from './env.schema';

@Injectable()
export class AppConfigService {
  constructor(private readonly configService: ConfigService<EnvConfig, true>) {}

  get nodeEnv(): EnvConfig['NODE_ENV'] {
    return this.configService.get('NODE_ENV', { infer: true });
  }

  get isProduction(): boolean {
    return this.nodeEnv === 'production';
  }

  get port(): number {
    return this.configService.get('PORT', { infer: true });
  }

  get databaseUrl(): string {
    return this.configService.get('DATABASE_URL', { infer: true });
  }

  get appDatabaseUrl(): string {
    return this.configService.get('APP_DATABASE_URL', { infer: true });
  }

  get redis(): { host: string; port: number; password?: string } {
    return {
      host: this.configService.get('REDIS_HOST', { infer: true }),
      port: this.configService.get('REDIS_PORT', { infer: true }),
      password: this.configService.get('REDIS_PASSWORD', { infer: true }),
    };
  }

  get storage(): {
    endpoint: string;
    bucket: string;
    accessKey: string;
    secretKey: string;
    region: string;
    forcePathStyle: boolean;
  } {
    return {
      endpoint: this.configService.get('STORAGE_ENDPOINT', { infer: true }),
      bucket: this.configService.get('STORAGE_BUCKET', { infer: true }),
      accessKey: this.configService.get('STORAGE_ACCESS_KEY', { infer: true }),
      secretKey: this.configService.get('STORAGE_SECRET_KEY', { infer: true }),
      region: this.configService.get('STORAGE_REGION', { infer: true }),
      forcePathStyle: this.configService.get('STORAGE_FORCE_PATH_STYLE', { infer: true }),
    };
  }

  get logLevel(): EnvConfig['LOG_LEVEL'] {
    return this.configService.get('LOG_LEVEL', { infer: true });
  }

  get corsOrigins(): string[] {
    return this.configService.get('CORS_ORIGINS', { infer: true });
  }

  get webAppUrl(): string {
    return this.configService.get('WEB_APP_URL', { infer: true });
  }

  get jwtAccessSecret(): string | undefined {
    return this.configService.get('JWT_ACCESS_SECRET', { infer: true });
  }

  get jwtRefreshSecret(): string | undefined {
    return this.configService.get('JWT_REFRESH_SECRET', { infer: true });
  }

  get sendgrid(): { apiKey?: string; fromEmail?: string } {
    return {
      apiKey: this.configService.get('SENDGRID_API_KEY', { infer: true }),
      fromEmail: this.configService.get('SENDGRID_FROM_EMAIL', { infer: true }),
    };
  }

  get mfaEncryptionKey(): string | undefined {
    return this.configService.get('MFA_ENCRYPTION_KEY', { infer: true });
  }

  get paystackSecretKey(): string | undefined {
    return this.configService.get('PAYSTACK_SECRET_KEY', { infer: true });
  }

  /**
   * One secret key per Paystack account, keyed by that account's
   * settlement currency - see PAYSTACK_SECRET_KEY_GHS/NGN/KES's doc
   * comment in env.schema.ts for why these are genuinely separate
   * accounts, not one multi-currency account. GHS falls back to the
   * legacy single-account paystackSecretKey above so an existing
   * deployment keeps working unchanged until/unless PAYSTACK_SECRET_KEY_GHS
   * is set explicitly.
   */
  get paystackSecretKeysByCurrency(): Readonly<Record<'GHS' | 'NGN' | 'KES', string | undefined>> {
    return {
      GHS: this.configService.get('PAYSTACK_SECRET_KEY_GHS', { infer: true }) ?? this.paystackSecretKey,
      NGN: this.configService.get('PAYSTACK_SECRET_KEY_NGN', { infer: true }),
      KES: this.configService.get('PAYSTACK_SECRET_KEY_KES', { infer: true }),
    };
  }

  get paymentMethodEncryptionKey(): string | undefined {
    return this.configService.get('PAYMENT_METHOD_ENCRYPTION_KEY', { infer: true });
  }

  get kioskPinLookupSecret(): string | undefined {
    return this.configService.get('KIOSK_PIN_LOOKUP_SECRET', { infer: true });
  }

  get twilio(): {
    accountSid?: string;
    authToken?: string;
    smsFrom?: string;
    whatsappFrom?: string;
    whatsappPayslipTemplateSid?: string;
  } {
    return {
      accountSid: this.configService.get('TWILIO_ACCOUNT_SID', { infer: true }),
      authToken: this.configService.get('TWILIO_AUTH_TOKEN', { infer: true }),
      smsFrom: this.configService.get('TWILIO_SMS_FROM', { infer: true }),
      whatsappFrom: this.configService.get('TWILIO_WHATSAPP_FROM', { infer: true }),
      whatsappPayslipTemplateSid: this.configService.get('TWILIO_WHATSAPP_PAYSLIP_TEMPLATE_SID', { infer: true }),
    };
  }

  get swaggerBasicAuth(): { user?: string; password?: string } {
    return {
      user: this.configService.get('SWAGGER_BASIC_AUTH_USER', { infer: true }),
      password: this.configService.get('SWAGGER_BASIC_AUTH_PASSWORD', { infer: true }),
    };
  }
}
