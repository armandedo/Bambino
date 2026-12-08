'use client';

import {
  type AdminProduct,
  AdminAddProductImageMutation,
  AdminAdjustInventoryMutation,
  AdminCreateProductImageCopyUploadMutation,
  AdminCreateProductImageUploadMutation,
  AdminCreateProductMutation,
  AdminProductQuery,
  AdminRemoveProductImageMutation,
  AdminUpdateProductMutation,
  AdminUpsertVariantMutation,
  CatalogueFiltersQuery,
  type ProductInput,
} from '@bambino/api-client';
import { AGE_GROUPS, parseColors, planVariants } from '@bambino/config';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardHeader,
  Checkbox,
  DataTable,
  MoneyText,
  SelectField,
  TextField,
  TextareaField,
} from '@bambino/ui';
import { useQuery } from '@tanstack/react-query';
import { useParams, useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import { QueryState, RequirePermission, useAction } from '@/components/kit';
import { errorMessage } from '@/lib/format';
import { makeShopCopy } from '@/lib/photo-copy';
import { api, useStaff } from '@/lib/session';

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

function useCatalogueFilters() {
  return useQuery({
    queryKey: ['catalogue-filters-full'],
    queryFn: async () => await api.request(CatalogueFiltersQuery),
  });
}

function ProductForm({ product }: { product: AdminProduct | null }) {
  const { can } = useStaff();
  const router = useRouter();
  const filters = useCatalogueFilters();
  const [error, setError] = useState<string | null>(null);
  const save = useAction(
    async (input: ProductInput) =>
      product
        ? (await api.request(AdminUpdateProductMutation, { id: product.id, input })).adminUpdateProduct
        : (await api.request(AdminCreateProductMutation, { input })).adminCreateProduct,
    { success: 'Product saved', invalidate: [['admin-products'], ['admin-product', product?.id ?? 'new']] },
  );

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? '').trim();
    const optional = (name: string) => text(name) || null;
    if (!text('categoryId')) return setError('Choose a category.');

    // A new product also takes its age groups, colours, price and opening stock, and the variants are made from them.
    let setup: { variants: ReturnType<typeof planVariants>; price: number; stock: number } | null = null;
    if (!product) {
      const ageSlugs = form.getAll('age').map(String);
      const colors = parseColors(text('colors'));
      const price = Number(text('price'));
      const stock = text('stock') === '' ? 0 : Number(text('stock'));
      if (ageSlugs.length === 0) return setError('Choose at least one age group.');
      if (colors.length === 0) return setError('Enter at least one colour, for example: White, Cream.');
      if (!Number.isSafeInteger(price) || price <= 0)
        return setError('Price must be a positive whole number of francs.');
      if (!Number.isSafeInteger(stock) || stock < 0 || stock > 10_000)
        return setError('Opening stock must be a whole number from 0 to 10,000.');
      const availableSizes = (filters.data?.sizes ?? []).map((s) => s.code);
      const variants = planVariants({ slug: 'PENDING', ageSlugs, colors, availableSizes });
      if (variants.length === 0) return setError('None of those age groups has a size set up yet.');
      setup = { variants, price, stock };
    }
    setError(null);
    save.mutate(
      {
        name: text('name'),
        description: text('description'),
        brand: text('brand') || 'Bambino',
        categoryId: text('categoryId'),
        material: optional('material'),
        sustainabilityInfo: optional('sustainabilityInfo'),
        careInstructions: optional('careInstructions'),
        subscriptionEligible: form.get('subscriptionEligible') === 'on',
        oneTimeEligible: form.get('oneTimeEligible') === 'on',
        isActive: form.get('isActive') === 'on',
      },
      {
        onSuccess: async (saved) => {
          if (product) return;
          const plan = setup;
          if (!plan) return router.replace(`/products/${saved.id}`);
          // The real address is only known now, so the SKUs are made from it.
          const ageSlugs = form.getAll('age').map(String);
          const availableSizes = (filters.data?.sizes ?? []).map((s) => s.code);
          const variants = planVariants({
            slug: saved.slug,
            ageSlugs,
            colors: parseColors(text('colors')),
            availableSizes,
          });
          const failed: string[] = [];
          for (const variant of variants) {
            try {
              const made = await api.request(AdminUpsertVariantMutation, {
                input: { productId: saved.id, ...variant, priceAmount: plan.price },
              });
              if (plan.stock > 0) {
                await api.request(AdminAdjustInventoryMutation, {
                  input: {
                    variantId: made.adminUpsertVariant.id,
                    locationCode: 'KGL-MAIN',
                    onHandDelta: plan.stock,
                    note: 'Opening stock',
                  },
                });
              }
            } catch {
              failed.push(variant.sku);
            }
          }
          if (failed.length > 0) {
            setError(
              `The product was created, but these variants could not be: ${failed.join(', ')}. Open the product to add them.`,
            );
            return;
          }
          router.replace(`/products/${saved.id}`);
        },
      },
    );
  }

  const visibility = useAction(
    () => {
      if (!product) throw new Error('Save the product first.');
      return api.request(AdminUpdateProductMutation, {
        id: product.id,
        input: {
          name: product.name,
          description: product.description,
          brand: product.brand,
          categoryId: product.category.id,
          material: product.material,
          sustainabilityInfo: product.sustainabilityInfo,
          careInstructions: product.careInstructions,
          subscriptionEligible: product.subscriptionEligible,
          oneTimeEligible: product.oneTimeEligible,
          isActive: !product.isActive,
        },
      });
    },
    {
      success: product?.isActive ? 'Product removed from shop' : 'Product restored',
      invalidate: [['admin-products'], ['admin-product', product?.id]],
    },
  );
  const readOnly = !can('product:write');
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate aria-label="Product details">
      {error ? (
        <Alert tone="danger" live>
          {error}
        </Alert>
      ) : null}
      <fieldset disabled={readOnly} className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Name" name="name" defaultValue={product?.name ?? ''} required />
          <TextField label="Brand" name="brand" defaultValue={product?.brand ?? 'Bambino'} />
          <SelectField
            label="Category"
            name="categoryId"
            defaultValue={product?.category.id ?? ''}
            placeholder="Choose a category"
            options={(filters.data?.categories ?? []).map((c) => ({ value: c.id, label: c.name }))}
          />
        </div>
        <TextareaField
          label="Description"
          name="description"
          defaultValue={product?.description ?? ''}
          rows={3}
          required
        />
        <div className="grid gap-4 sm:grid-cols-3">
          <TextField label="Material" name="material" defaultValue={product?.material ?? ''} />
          <TextField label="Care" name="careInstructions" defaultValue={product?.careInstructions ?? ''} />
          <TextField
            label="Sustainability"
            name="sustainabilityInfo"
            defaultValue={product?.sustainabilityInfo ?? ''}
          />
        </div>
        {product ? null : (
          <fieldset className="flex flex-col gap-4 rounded-lg border border-border p-4">
            <legend className="px-1 text-sm font-medium">Where it is sold</legend>
            <p className="text-sm text-foreground-muted">
              Choose the age groups. A variant is made for every colour and every size in them, with the price
              and stock below. Add or change variants later on the product page.
            </p>
            <div className="flex flex-col gap-2">
              {AGE_GROUPS.map((group, index) => (
                <Checkbox
                  key={group.slug}
                  name="age"
                  value={group.slug}
                  label={`Category ${String.fromCharCode(65 + index)}: ${group.label}, ${group.ages} (sizes ${group.sizeCodes.join(', ')})`}
                />
              ))}
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <TextField label="Colours" name="colors" hint="Separate with commas: White, Cream, Soft pink" />
              <TextField label="Price (RWF)" name="price" inputMode="numeric" hint="Whole francs" />
              <TextField
                label="Opening stock, each"
                name="stock"
                inputMode="numeric"
                hint="Units for every variant; 0 to add later"
              />
            </div>
          </fieldset>
        )}
        <div className="flex flex-wrap gap-6">
          <Checkbox
            name="subscriptionEligible"
            label="In subscriptions"
            defaultChecked={product?.subscriptionEligible ?? true}
          />
          <Checkbox
            name="oneTimeEligible"
            label="Sold one-time"
            defaultChecked={product?.oneTimeEligible ?? true}
          />
          <Checkbox name="isActive" label="Visible in the shop" defaultChecked={product?.isActive ?? false} />
        </div>
      </fieldset>
      {product && !readOnly ? (
        <Button
          type="button"
          variant="outline"
          loading={visibility.isPending}
          onClick={() => visibility.mutate(undefined)}
        >
          {product.isActive ? 'Remove from shop' : 'Restore to shop'}
        </Button>
      ) : null}
      {readOnly ? null : (
        <Button type="submit" className="w-fit" loading={save.isPending}>
          {product ? 'Save changes' : 'Create product'}
        </Button>
      )}
    </form>
  );
}

function Variants({ product }: { product: AdminProduct }) {
  const { can } = useStaff();
  const filters = useCatalogueFilters();
  const [error, setError] = useState<string | null>(null);
  const add = useAction(
    (input: { id?: string; sku: string; sizeCode: string; color: string; priceAmount: number }) =>
      api.request(AdminUpsertVariantMutation, { input: { productId: product.id, ...input } }),
    { success: 'Variant saved', invalidate: [['admin-product', product.id]] },
  );
  return (
    <div className="flex flex-col gap-4">
      {error ? (
        <Alert tone="danger" live>
          {error}
        </Alert>
      ) : null}
      <DataTable
        caption="Variants"
        captionHidden
        rows={[...product.variants].sort((a, b) => a.size.sortOrder - b.size.sortOrder)}
        rowKey={(v) => v.id}
        empty="No variants yet."
        columns={[
          {
            key: 'sku',
            header: 'SKU',
            rowHeader: true,
            cell: (v) => <span className="font-mono text-xs">{v.sku}</span>,
          },
          { key: 'size', header: 'Size', cell: (v) => v.size.label },
          { key: 'color', header: 'Colour', cell: (v) => v.color },
          {
            key: 'price',
            header: 'Price',
            align: 'end',
            cell: (v) =>
              can('product:write') ? (
                <form
                  aria-label={`Edit price for ${v.sku}`}
                  onSubmit={(event) => {
                    event.preventDefault();
                    const priceAmount = Number(new FormData(event.currentTarget).get('price'));
                    if (!Number.isSafeInteger(priceAmount) || priceAmount <= 0)
                      return setError('Price must be a positive whole number of francs.');
                    setError(null);
                    add.mutate({ id: v.id, sku: v.sku, sizeCode: v.size.code, color: v.color, priceAmount });
                  }}
                >
                  <TextField
                    label={`Price for ${v.sku} (RWF)`}
                    name="price"
                    inputMode="numeric"
                    defaultValue={String(v.price.amount)}
                  />
                  <Button type="submit" loading={add.isPending}>
                    Save price
                  </Button>
                </form>
              ) : (
                <MoneyText value={v.price} />
              ),
          },
          {
            key: 'stock',
            header: 'New stock',
            cell: (v) => (v.inStock ? <Badge tone="success">Yes</Badge> : <Badge>No</Badge>),
          },
          {
            key: 'garments',
            header: 'Garments to reserve',
            cell: (v) => (v.availableForSubscription ? <Badge tone="success">Yes</Badge> : <Badge>No</Badge>),
          },
        ]}
      />
      {can('product:write') ? (
        <form
          className="flex flex-wrap items-end gap-3 rounded-lg border border-border bg-background p-3"
          aria-label="Add a variant"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            const priceAmount = Number(form.get('price'));
            if (!Number.isSafeInteger(priceAmount) || priceAmount <= 0)
              return setError('Price must be a positive whole number of francs.');
            setError(null);
            add.mutate(
              {
                sku: String(form.get('sku') ?? '').trim(),
                sizeCode: String(form.get('size') ?? ''),
                color: String(form.get('color') ?? '').trim(),
                priceAmount,
              },
              { onSuccess: () => (event.target as HTMLFormElement).reset() },
            );
          }}
        >
          <TextField label="SKU" name="sku" required />
          <SelectField
            label="Size"
            name="size"
            placeholder="Choose"
            options={(filters.data?.sizes ?? []).map((s) => ({ value: s.code, label: s.label }))}
          />
          <TextField label="Colour" name="color" required />
          <TextField
            label="Price (RWF)"
            name="price"
            inputMode="numeric"
            required
            error={error ?? undefined}
          />
          <Button type="submit" variant="outline" loading={add.isPending}>
            Add variant
          </Button>
        </form>
      ) : null}
      <p className="text-sm text-foreground-muted">
        Price changes are written to the audit log. Existing orders keep the price they were placed at.
      </p>
    </div>
  );
}

/**
 * Uploads a smaller copy of the photo for the shop to show, next to the original. Best effort: if the copy cannot
 * be made or uploaded, the photo is still added and the shop shows the original.
 */
async function uploadShopCopy(file: File, mediaAssetId: string): Promise<void> {
  try {
    const copy = await makeShopCopy(file);
    if (!copy) return;
    const { adminCreateProductImageCopyUpload: target } = await api.request(
      AdminCreateProductImageCopyUploadMutation,
      { mediaAssetId, contentType: copy.type, byteSize: copy.size },
    );
    await fetch(target.uploadUrl, {
      method: target.method,
      headers: Object.fromEntries(target.headers.map((h) => [h.name, h.value])),
      body: copy,
    });
  } catch {
    // The API checks the copy before using it; without one the original is shown.
  }
}

/**
 * Uploads straight to object storage with a signed URL, the original and a smaller copy for the shop; the API
 * checks the stored files before attaching them.
 */
function Images({ product }: { product: AdminProduct }) {
  const { can } = useStaff();
  const [file, setFile] = useState<File | null>(null);
  const [altText, setAltText] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const upload = useAction(
    async () => {
      if (!file) throw new Error('Choose a file.');
      const { adminCreateProductImageUpload: target } = await api.request(
        AdminCreateProductImageUploadMutation,
        {
          productId: product.id,
          contentType: file.type,
          byteSize: file.size,
        },
      );
      const response = await fetch(target.uploadUrl, {
        method: target.method,
        headers: Object.fromEntries(target.headers.map((h) => [h.name, h.value])),
        body: file,
      });
      if (!response.ok) throw new Error(`The storage service refused the upload (${response.status}).`);
      await uploadShopCopy(file, target.mediaAssetId);
      return api.request(AdminAddProductImageMutation, {
        productId: product.id,
        mediaAssetId: target.mediaAssetId,
        altText: altText.trim(),
      });
    },
    { success: 'Photo added', invalidate: [['admin-product', product.id]] },
  );
  const remove = useAction((imageId: string) => api.request(AdminRemoveProductImageMutation, { imageId }), {
    success: 'Photo removed',
    invalidate: [['admin-product', product.id]],
  });

  return (
    <div className="flex flex-col gap-4">
      {product.images.length === 0 ? (
        <p className="text-sm text-foreground-muted">No photos yet. The shop shows a drawn placeholder.</p>
      ) : null}
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {product.images.map((image) => (
          <li key={image.id} className="flex flex-col gap-2">
            {/* Plain img: photos are served from object storage. */}
            <img
              src={image.url}
              alt={image.altText}
              className="aspect-square w-full rounded-lg border border-border object-cover"
            />
            {can('product:write') ? (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => remove.mutate(image.id)}
                loading={remove.isPending && remove.variables === image.id}
              >
                Remove<span className="sr-only"> photo: {image.altText}</span>
              </Button>
            ) : null}
          </li>
        ))}
      </ul>
      {can('product:write') ? (
        <form
          className="flex flex-col gap-3 rounded-lg border border-border bg-background p-3"
          aria-label="Add a photo"
          onSubmit={(event) => {
            event.preventDefault();
            if (!file) return setProblem('Choose a file.');
            if (!IMAGE_TYPES.includes(file.type)) return setProblem('Use a JPEG, PNG or WebP image.');
            if (file.size > MAX_IMAGE_BYTES) return setProblem('The image must be 5 MB or smaller.');
            if (altText.trim().length < 3)
              return setProblem('Describe the photo for people who cannot see it.');
            setProblem(null);
            upload.mutate(undefined, {
              onSuccess: () => {
                setFile(null);
                setAltText('');
                (event.target as HTMLFormElement).reset();
              },
            });
          }}
        >
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            Photo (JPEG, PNG or WebP, up to 5 MB)
            <input
              type="file"
              accept={IMAGE_TYPES.join(',')}
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              className="text-sm font-normal file:mr-3 file:rounded-full file:border-0 file:bg-primary-soft file:px-4 file:py-2 file:font-semibold file:text-primary-soft-foreground"
            />
          </label>
          <TextField
            label="Description (alt text)"
            value={altText}
            onChange={(event) => setAltText(event.target.value)}
            error={problem ?? undefined}
          />
          <Button type="submit" variant="outline" className="w-fit" loading={upload.isPending}>
            Upload photo
          </Button>
          {upload.isError ? <p className="text-sm text-danger">{errorMessage(upload.error)}</p> : null}
        </form>
      ) : null}
    </div>
  );
}

function ProductEditor({ id }: { id: string }) {
  const query = useQuery({
    queryKey: ['admin-product', id],
    queryFn: async () => (await api.request(AdminProductQuery, { id })).adminProduct,
    enabled: id !== 'new',
  });
  if (id === 'new') {
    return (
      <Card>
        <CardHeader
          title="New product"
          description="Choose its age groups, colours and price here. Add photos after creating it."
          level={2}
        />
        <ProductForm product={null} />
      </Card>
    );
  }
  return (
    <QueryState query={query} what="this product">
      {(product) =>
        !product ? (
          <Alert tone="warning">Product not found.</Alert>
        ) : (
          <div className="flex flex-col gap-6">
            <Card>
              <CardHeader title={product.name} description={`/products/${product.slug}`} level={2} />
              <ProductForm key={`${product.id}-${product.isActive}`} product={product} />
            </Card>
            <Card>
              <CardHeader title="Variants and prices" level={2} />
              <Variants product={product} />
            </Card>
            <Card>
              <CardHeader title="Photos" level={2} />
              <Images product={product} />
            </Card>
          </div>
        )
      }
    </QueryState>
  );
}

export default function ProductPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <RequirePermission permission="product:read">
      <ProductEditor id={id} />
    </RequirePermission>
  );
}
