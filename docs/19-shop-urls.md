# 19. Shop addresses

Decided by the owner on 2026-12-08 as part of the SEO work. One clean, lowercase address per shelf and per product,
with no trailing slash. Filters never create a second indexable page.

## The scheme

| Address             | What it shows                             | Example                             |
| ------------------- | ----------------------------------------- | ----------------------------------- |
| `/`                 | Every product (the home page is the shop) | `/`                                 |
| `/[age]`            | One of the five shop ages                 | `/baby`                             |
| `/[category]`       | One category, all ages                    | `/sleepwear`                        |
| `/[age]/[category]` | One category within one age               | `/baby/sleepwear`                   |
| `/products/[slug]`  | One product, however it was reached       | `/products/grinch-christmas-pajama` |

- Ages: `newborn`, `baby`, `little-kids`, `kids`, `teens` (`apps/web/lib/shop-ages.ts`). Categories come from the
  database. An age wins over a category with the same slug, and a category can only follow an age. Anything else
  answers 404.
- Search, size, price, availability, sort and paging stay in the query (`?q=`, `?size=`, `?min=`, `?max=`, `?stock=`,
  `?sort=`, `?after=`, `?page=`). Every shelf's canonical link is its clean path without them.
- A product has one address. Its breadcrumb is Home > age > category > product, where the age is the one holding
  most of the product's sizes (the younger one on a tie).
- All reading and writing of these addresses is in `apps/web/lib/shop-url.ts` (unit tested).

## Old addresses

| Old                                          | Now                                 | Where                     |
| -------------------------------------------- | ----------------------------------- | ------------------------- |
| `/shop`, `/shop?age=…&category=…&…`          | `/`, `/[age]/[category]?…`          | `apps/web/proxy.ts`       |
| `/?age=…`, `/?category=…`                    | the clean path                      | `apps/web/proxy.ts`       |
| finer ages from older links (`?age=toddler`) | the shop age holding them (`/baby`) | `apps/web/proxy.ts`       |
| Any address with capital letters             | the lowercase address               | `apps/web/proxy.ts`       |
| `/shop/[slug]`, `/product/[slug]`            | `/products/[slug]`                  | `apps/web/next.config.ts` |

Every one answers 301. The other old routes in `next.config.ts` (plans, subscriptions, about…) also answer 301 now.

## The site address

`NEXT_PUBLIC_SITE_URL` (`apps/web/lib/site-url.ts`) is the only place the public address is set. Canonical links,
`sitemap.xml`, `robots.txt` and the product links in WhatsApp orders are built from it. It is inlined at build time:
when the domain is live, change it and rebuild. Indexing stays off until then (robots.txt `Disallow: /` while
`SITE_INDEXING` is not `true`, and a `noindex` meta tag on every page).
