import { Inject, Injectable } from '@nestjs/common';
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { AppConfigService } from '@africahr/platform-core';
import { STORAGE_CLIENT } from './storage.constants';

const DEFAULT_EXPIRY_SECONDS = 15 * 60;

export interface StorageUsage {
  usedBytes: number;
  objectCount: number;
}

/**
 * Every file transfer goes browser <-> storage directly via a short-lived
 * signed URL, never through the API - the Next.js proxy's generic
 * `/api/[...path]` route reads every request body with `await
 * request.text()`, which is lossy for binary data, so it can never carry a
 * file. This service hands out URLs for that path.
 *
 * getObjectBytes is the one deliberate exception: server-side PDF
 * generation (see InvoicePdfService) needs an organization's logo bytes
 * embedded directly into the PDF it assembles in-process, not a URL for a
 * browser to fetch - there's no browser involved in that request at all.
 */
@Injectable()
export class StorageService {
  private readonly bucket: string;

  constructor(
    @Inject(STORAGE_CLIENT) private readonly client: S3Client,
    config: AppConfigService,
  ) {
    this.bucket = config.storage.bucket;
  }

  getUploadUrl(key: string, contentType: string, expiresInSeconds = DEFAULT_EXPIRY_SECONDS): Promise<string> {
    const command = new PutObjectCommand({ Bucket: this.bucket, Key: key, ContentType: contentType });
    return getSignedUrl(this.client, command, { expiresIn: expiresInSeconds });
  }

  /**
   * fileName, when given, sets ResponseContentDisposition so the browser
   * (and any PDF viewer it opens the response in) shows/suggests that name
   * instead of the object key - which is prefixed with a randomUUID() to
   * guarantee uniqueness (see e.g. PolicyService.createUploadUrl) and so
   * is never something a person should see.
   */
  getViewUrl(key: string, options?: { expiresInSeconds?: number; fileName?: string }): Promise<string> {
    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: key,
      ResponseContentDisposition: options?.fileName ? `inline; filename="${options.fileName}"` : undefined,
    });
    return getSignedUrl(this.client, command, { expiresIn: options?.expiresInSeconds ?? DEFAULT_EXPIRY_SECONDS });
  }

  async deleteObject(key: string): Promise<void> {
    await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
  }

  /**
   * Confirms an object the browser was asked to PUT actually landed in the
   * bucket, before a caller commits to anything that assumes it's there
   * (e.g. a DB row with no other way to tell "uploaded" from "never
   * uploaded" apart - see PolicyService.create). Any error other than "not
   * found" (network blip, permissions) is rethrown rather than treated as
   * false, since silently reporting those as "missing" would be just as
   * misleading as not checking at all.
   */
  async objectExists(key: string): Promise<boolean> {
    try {
      await this.client.send(new HeadObjectCommand({ Bucket: this.bucket, Key: key }));
      return true;
    } catch (error) {
      const statusCode = (error as { $metadata?: { httpStatusCode?: number } })?.$metadata?.httpStatusCode;
      if (statusCode === 404) {
        return false;
      }
      throw error;
    }
  }

  async getObjectBytes(key: string): Promise<Buffer> {
    const response = await this.client.send(new GetObjectCommand({ Bucket: this.bucket, Key: key }));
    const bytes = await response.Body?.transformToByteArray();
    return Buffer.from(bytes ?? []);
  }

  /**
   * Sums size/count across every object in the bucket - for an operational
   * dashboard widget, not anything tenant-scoped (this bucket holds every
   * tenant's uploads together, prefixed by tenantId, not one bucket per
   * tenant). Paginates via ContinuationToken since ListObjectsV2 caps each
   * response at 1000 keys.
   */
  async getStorageUsage(): Promise<StorageUsage> {
    let usedBytes = 0;
    let objectCount = 0;
    let continuationToken: string | undefined;

    do {
      const response = await this.client.send(
        new ListObjectsV2Command({
          Bucket: this.bucket,
          ContinuationToken: continuationToken,
        }),
      );

      for (const object of response.Contents ?? []) {
        usedBytes += object.Size ?? 0;
        objectCount += 1;
      }

      continuationToken = response.IsTruncated ? response.NextContinuationToken : undefined;
    } while (continuationToken);

    return { usedBytes, objectCount };
  }
}
