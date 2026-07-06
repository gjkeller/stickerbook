import { S3Client, GetObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env, hasR2 } from "@/env";

/**
 * Cloudflare R2 client (S3-compatible). Images are ALWAYS served from the R2
 * public/custom domain, never through Vercel's image optimizer
 * (docs/descriptive/ops.md).
 *
 * Raw uploads live under the `raw/` prefix, which has a 24h lifecycle rule (D7).
 */

let _client: S3Client | undefined;

function client(): S3Client {
  if (!hasR2()) {
    throw new Error(
      "R2 is not configured. Set R2_ACCOUNT_ID / R2_ACCESS_KEY_ID / " +
        "R2_SECRET_ACCESS_KEY / R2_BUCKET (see apps/web/README.md → R2 setup).",
    );
  }
  if (!_client) {
    _client = new S3Client({
      region: "auto",
      endpoint: `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: env.R2_ACCESS_KEY_ID!,
        secretAccessKey: env.R2_SECRET_ACCESS_KEY!,
      },
    });
  }
  return _client;
}

/** Presigned PUT URL for a direct browser → R2 upload. */
export async function signUploadUrl(
  key: string,
  contentType: string,
  expiresInSeconds = 300,
): Promise<string> {
  const cmd = new PutObjectCommand({
    Bucket: env.R2_BUCKET!,
    Key: key,
    ContentType: contentType,
  });
  return getSignedUrl(client(), cmd, { expiresIn: expiresInSeconds });
}

/** Presigned GET URL (for private objects; public ones use publicUrl). */
export async function signDownloadUrl(
  key: string,
  expiresInSeconds = 300,
): Promise<string> {
  const cmd = new GetObjectCommand({ Bucket: env.R2_BUCKET!, Key: key });
  return getSignedUrl(client(), cmd, { expiresIn: expiresInSeconds });
}

/** Public URL for an object served from the R2 custom domain. */
export function publicUrl(key: string): string | null {
  if (!env.R2_PUBLIC_URL) return null;
  return `${env.R2_PUBLIC_URL.replace(/\/$/, "")}/${key}`;
}

/** Server-side upload of a byte buffer to R2 (raw photos, cutout PNGs). */
export async function putObject(
  key: string,
  body: Buffer | Uint8Array,
  contentType: string,
): Promise<void> {
  await client().send(
    new PutObjectCommand({
      Bucket: env.R2_BUCKET!,
      Key: key,
      Body: body,
      ContentType: contentType,
    }),
  );
}

/** Fetch an object's bytes from R2 (server-side). */
export async function getObject(key: string): Promise<Buffer> {
  const out = await client().send(
    new GetObjectCommand({ Bucket: env.R2_BUCKET!, Key: key }),
  );
  const bytes = await out.Body!.transformToByteArray();
  return Buffer.from(bytes);
}

/** Build the raw-upload key for a capture (24h TTL prefix). */
export function rawKey(userId: string, filename: string): string {
  return `raw/${userId}/${Date.now()}-${filename}`;
}

/** Build a cutout PNG key (permanent — no lifecycle rule). */
export function cutoutKey(captureId: string, index: number): string {
  return `cutouts/${captureId}/${index}.png`;
}
