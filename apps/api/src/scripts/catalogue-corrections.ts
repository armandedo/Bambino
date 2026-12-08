import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { connectDatabase } from '@bambino/database/client';
import { schema } from '@bambino/database';
import { asc, eq, sql } from '@bambino/database/orm';
import { loadEnv } from '../config/env';
import { loadLocalEnvFile } from '../server/env-file';

/**
 * Applies a reviewed set of catalogue corrections (names, descriptions, categories, colour labels, photo alt text).
 *
 *   pnpm --filter @bambino/api catalogue:corrections [file]            shows what would change, writes nothing
 *   pnpm --filter @bambino/api catalogue:corrections [file] --apply    writes the changes in one transaction
 *
 * It never changes prices, stock, SKUs, IDs or web addresses, and never deletes anything: a variant that should
 * no longer be offered is taken off sale and keeps its SKU, its stock count and its order history. Being on sale
 * and holding stock are separate: this script never zeroes, moves or adds up stock. For every option it takes off
 * sale it prints a reconciliation row (SKU, size, quantity, and the option proposed to keep) for staff to act on
 * by hand. A product whose current
 * name is neither the expected old name nor the corrected one is left alone and reported, so a record edited
 * since the review is not overwritten. Running it twice changes nothing the second time.
 * See docs/17-catalogue-audit.md.
 */
interface Corrections {
  categories: { slug: string; name: string }[];
  products: {
    id: string;
    slug: string;
    expectName: string;
    set: { name: string; description: string; material: string | null; category?: string; active?: boolean };
    variants: {
      id: string;
      sku: string;
      expectColor: string;
      color?: string;
      active?: boolean;
      /** For a duplicate option: the SKU proposed to carry on being sold in its place. */
      retain?: string;
    }[];
    images: { position: number; altText: string }[];
  }[];
}

loadLocalEnvFile();
const env = loadEnv();
const args = process.argv.slice(2);
const apply = args.includes('--apply');
const file = resolve(
  args.find((arg) => !arg.startsWith('--')) ?? '../../docs/catalogue-corrections/corrections.json',
);
const out = (text: string) => process.stdout.write(`${text}\n`);
const connection = connectDatabase(env.DATABASE_URL);

class Abort extends Error {}

try {
  const corrections = JSON.parse(await readFile(file, 'utf8')) as Corrections;
  const changes: string[] = [];
  const skipped: string[] = [];
  const warnings: string[] = [];
  const reconciliation: string[] = [];
  const change = (what: string, from: unknown, to: unknown) =>
    changes.push(`  ${what}: ${JSON.stringify(from)} -> ${JSON.stringify(to)}`);

  try {
    await connection.db.transaction(async (tx) => {
      const before = await fingerprint(tx);

      // Categories: added when missing, placed after the existing ones.
      const categories = await tx.select().from(schema.categories).orderBy(asc(schema.categories.sortOrder));
      const bySlug = new Map(categories.map((category) => [category.slug, category.id]));
      let nextOrder = Math.max(0, ...categories.map((category) => category.sortOrder)) + 1;
      for (const category of corrections.categories) {
        if (bySlug.has(category.slug)) continue;
        const [row] = await tx
          .insert(schema.categories)
          .values({ slug: category.slug, name: category.name, sortOrder: nextOrder++ })
          .returning({ id: schema.categories.id });
        if (!row) throw new Error('Category insert returned no row');
        bySlug.set(category.slug, row.id);
        changes.push(`category added: ${category.name} (${category.slug})`);
      }
      const slugOf = new Map([...bySlug].map(([slug, id]) => [id, slug]));

      for (const item of corrections.products) {
        const [product] = await tx.select().from(schema.products).where(eq(schema.products.id, item.id));
        if (!product || product.slug !== item.slug) {
          skipped.push(`${item.slug}: no product with this ID and web address`);
          continue;
        }
        if (product.name !== item.expectName && product.name !== item.set.name) {
          skipped.push(
            `${item.slug}: named "${product.name}" now, expected "${item.expectName}"; edited since review`,
          );
          continue;
        }
        const start = changes.length;
        changes.push(`${item.slug}`);

        const next: Partial<typeof schema.products.$inferInsert> = {};
        if (product.name !== item.set.name) change('name', product.name, (next.name = item.set.name));
        if (product.description !== item.set.description)
          change('description', product.description, (next.description = item.set.description));
        if (product.material !== item.set.material)
          change('material', product.material, (next.material = item.set.material));
        if (item.set.active === false && product.isActive)
          change('shown in the shop', true, (next.isActive = false));
        if (item.set.category) {
          const categoryId = bySlug.get(item.set.category);
          if (!categoryId) throw new Abort(`${item.slug}: category "${item.set.category}" does not exist`);
          if (product.categoryId !== categoryId) {
            change('category', slugOf.get(product.categoryId), item.set.category);
            next.categoryId = categoryId;
          }
        }
        if (Object.keys(next).length)
          await tx
            .update(schema.products)
            .set({ ...next, updatedAt: new Date() })
            .where(eq(schema.products.id, product.id));

        for (const wanted of item.variants) {
          const [variant] = await tx
            .select()
            .from(schema.productVariants)
            .where(eq(schema.productVariants.id, wanted.id));
          if (!variant || variant.productId !== product.id || variant.sku !== wanted.sku) {
            skipped.push(`${item.slug}: variant ${wanted.sku} not found on this product`);
            continue;
          }
          const edit: Partial<typeof schema.productVariants.$inferInsert> = {};
          if (wanted.color !== undefined && variant.color !== wanted.color) {
            if (variant.color !== wanted.expectColor) {
              skipped.push(
                `${item.slug}: ${wanted.sku} is "${variant.color}" now, expected "${wanted.expectColor}"`,
              );
              continue;
            }
            change(`${wanted.sku} colour`, variant.color, (edit.color = wanted.color));
          }
          if (wanted.active === false) {
            if (variant.isActive) change(`${wanted.sku} on sale`, true, (edit.isActive = false));
            const stock = await tx
              .select({
                onHand: schema.inventoryItems.quantityOnHand,
                reserved: schema.inventoryItems.quantityReserved,
              })
              .from(schema.inventoryItems)
              .where(eq(schema.inventoryItems.variantId, variant.id));
            const onHand = stock.reduce((sum, row) => sum + row.onHand, 0);
            const reserved = stock.reduce((sum, row) => sum + row.reserved, 0);
            reconciliation.push(
              `| ${wanted.sku} | ${variant.sizeCode} | ${onHand} | ${reserved} | ${wanted.retain ?? 'none: off sale until identified'} |`,
            );
          }
          if (Object.keys(edit).length)
            await tx
              .update(schema.productVariants)
              .set({ ...edit, updatedAt: new Date() })
              .where(eq(schema.productVariants.id, variant.id));
        }

        const images = await tx
          .select()
          .from(schema.productImages)
          .where(eq(schema.productImages.productId, product.id));
        for (const wanted of item.images) {
          const image = images.find((row) => row.sortOrder === wanted.position - 1);
          if (!image) {
            warnings.push(
              `${item.slug}: no photo at position ${wanted.position} yet (import the style photos first)`,
            );
            continue;
          }
          if (image.altText === wanted.altText) continue;
          change(`photo ${wanted.position} alt text`, image.altText, wanted.altText);
          await tx
            .update(schema.productImages)
            .set({ altText: wanted.altText })
            .where(eq(schema.productImages.id, image.id));
        }
        if (changes.length === start + 1) changes.pop();
      }

      const after = await fingerprint(tx);
      if (after !== before)
        throw new Error('Prices, stock, SKUs, IDs or web addresses changed: nothing was written.');
      if (!apply) throw new Abort('dry run');
    });
  } catch (error) {
    if (!(error instanceof Abort)) throw error;
    if (error.message !== 'dry run') {
      out(`Stopped, nothing written: ${error.message}`);
      process.exitCode = 1;
    }
  }

  for (const line of changes) out(line);
  for (const line of skipped) out(`skipped ${line}`);
  for (const line of warnings) out(`note ${line}`);
  if (reconciliation.length) {
    out(
      '\nStaff reconciliation: options off sale that keep their stock. Nothing here is changed by this script.',
    );
    out('| SKU off sale | Size | On hand | Reserved | Proposed option to keep selling |');
    out('| --- | --- | --- | --- | --- |');
    for (const line of reconciliation) out(line);
    out('');
  }
  const count = changes.filter((line) => line.startsWith('  ')).length;
  out(
    apply && process.exitCode !== 1
      ? `${count} changes written. Prices, stock, SKUs, IDs and web addresses verified unchanged.`
      : `${count} changes pending, nothing written. Add --apply to write them.`,
  );
} finally {
  await connection.close();
}

/** Everything this script must leave alone, as one comparable value. */
async function fingerprint(tx: Pick<typeof connection.db, 'select'>): Promise<string> {
  const products = await tx
    .select({ id: schema.products.id, slug: schema.products.slug })
    .from(schema.products)
    .orderBy(asc(schema.products.id));
  const variants = await tx
    .select({
      id: schema.productVariants.id,
      productId: schema.productVariants.productId,
      sku: schema.productVariants.sku,
      size: schema.productVariants.sizeCode,
      price: schema.productVariants.priceAmount,
      currency: schema.productVariants.currency,
    })
    .from(schema.productVariants)
    .orderBy(asc(schema.productVariants.id));
  const stock = await tx
    .select({
      id: schema.inventoryItems.id,
      variantId: schema.inventoryItems.variantId,
      location: schema.inventoryItems.locationCode,
      onHand: schema.inventoryItems.quantityOnHand,
      reserved: schema.inventoryItems.quantityReserved,
    })
    .from(schema.inventoryItems)
    .orderBy(asc(schema.inventoryItems.id));
  const [movements] = await tx.select({ n: sql<number>`count(*)::int` }).from(schema.inventoryMovements);
  const [images] = await tx.select({ n: sql<number>`count(*)::int` }).from(schema.productImages);
  return JSON.stringify({ products, variants, stock, movements, images });
}
