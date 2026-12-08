import { connectDatabase } from '@bambino/database/client';
import { schema } from '@bambino/database';
import { and, eq, isNull } from '@bambino/database/orm';
import sharp from 'sharp';
import { loadEnv } from '../config/env';
import { createStorageProvider } from '../providers/storage-factory';
import { loadLocalEnvFile } from '../server/env-file';
import { COPY_LONG_EDGE, MAX_COPY_BYTES, copyObjectKey } from '../services/media-service';

/**
 * Makes the shop's smaller copy of every product photo that has none yet.
 *
 *   pnpm --filter @bambino/api photos:copies            dry run: downloads each original, reports the copy's size
 *   pnpm --filter @bambino/api photos:copies --apply    also uploads each copy and records it in the database
 *
 * Originals are only read: nothing is deleted or overwritten. Each copy is stored next to its original
 * (<key>.display.webp), at most 1600 pixels on its longest side. Running it again skips photos that already have a
 * copy. Writes to DATABASE_URL and the configured object storage, so run it against staging first.
 */
loadLocalEnvFile();
const env = loadEnv();
const apply = process.argv.includes('--apply');
const connection = connectDatabase(env.DATABASE_URL);
const storage = createStorageProvider(env);
const out = (text: string) => process.stdout.write(`${text}\n`);
const kb = (bytes: number) => `${Math.round(bytes / 1024)} KB`;

try {
  const assets = await connection.db
    .select({ id: schema.mediaAssets.id, objectKey: schema.mediaAssets.objectKey })
    .from(schema.mediaAssets)
    .where(and(eq(schema.mediaAssets.purpose, 'PRODUCT_IMAGE'), isNull(schema.mediaAssets.displayByteSize)));
  out(
    `${assets.length} photo(s) without a copy. ${apply ? 'Making and uploading copies.' : 'Dry run: nothing is written.'}`,
  );

  let before = 0;
  let after = 0;
  const problems: string[] = [];
  for (const asset of assets) {
    try {
      const response = await fetch(storage.publicUrl(asset.objectKey));
      if (!response.ok) throw new Error(`download failed (${response.status})`);
      const original = Buffer.from(await response.arrayBuffer());
      const copy = await sharp(original)
        .rotate()
        .resize({ width: COPY_LONG_EDGE, height: COPY_LONG_EDGE, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 80 })
        .toBuffer();
      if (copy.length > MAX_COPY_BYTES) throw new Error(`copy is ${kb(copy.length)}, over the 1 MB limit`);
      if (copy.length >= original.length) {
        out(`  ${asset.objectKey}: already small (${kb(original.length)}), left as it is`);
        continue;
      }
      before += original.length;
      after += copy.length;
      out(`  ${asset.objectKey}: ${kb(original.length)} -> ${kb(copy.length)}`);
      if (!apply) continue;

      const key = copyObjectKey(asset.objectKey, 'image/webp');
      const target = await storage.createUpload(key, 'image/webp');
      const put = await fetch(target.url, { method: target.method, headers: target.headers, body: copy });
      if (!put.ok) throw new Error(`upload refused (${put.status})`);
      const stored = await storage.stat(key);
      if (!stored || stored.byteSize !== copy.length)
        throw new Error('storage does not show the copy after upload');
      await connection.db
        .update(schema.mediaAssets)
        .set({ displayObjectKey: key, displayByteSize: stored.byteSize })
        .where(eq(schema.mediaAssets.id, asset.id));
    } catch (error) {
      problems.push(`${asset.objectKey}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  out(`Originals ${kb(before)}, copies ${kb(after)}${apply ? '' : ' (dry run)'}.`);
  for (const problem of problems) out(`  skipped ${problem}`);
  if (problems.length > 0) process.exitCode = 1;
} finally {
  await connection.close();
}
