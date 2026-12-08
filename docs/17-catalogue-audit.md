# Catalogue audit and corrections (November 2026)

An audit of the 32 products in the preview catalogue, read on 16 November 2026 through the public shop API and from every product photo, followed by the owner's decisions and a prepared set of corrections.

**Status:** corrections are prepared and verified on an isolated local copy of the catalogue. Nothing has been applied to the deployed catalogue. After the corrections 21 of the 32 products are on sale; 11 wait for the owner checklist at the end.

## What the audit found

- Names that did not match the photo: "Turquoise Trousers" is a top-and-trousers outfit; "Baby Bodysuit" and "Romper Collection" show four and six garments; two products were both called "Trousers Outfit"; "Sleeve Top", "Trousers" and three lower-case names said little.
- Categories: a skirt, shorts and five outfits under Trousers; leggings under Rompers; a top, a gilet and a bathrobe under Accessories.
- Colours: one garment's colours entered as choices (Denim Skirt: Blue, Red, White); one colour of a multi-coloured item recorded as its colour; "PINK", "RED" and "And light grey".
- Text: one description was an instruction for generating a picture; five were only the product name; one started with a stray "Sportswear" and a tab; one photo's alt text described a different product.
- Material: 30 of 32 said "Cotton", including plush, velvet-look and denim-look items. None is confirmed.
- Six assortment photos (bibs, bodysuits, socks and booties, hats, blankets, shirts and rompers) show 6 to 9 items while the record offers 1 to 6 colours.

## Owner decisions

1. Every top-and-trousers outfit includes both pieces for the listed price.
2. Baby Bodysuit, Bodysuit Collection, Romper Collection, Trousers and Trouser Collection include every garment pictured for the listed price.
3. Assortment products let the customer choose the exact pictured style. They are not whole-photo bundles.
4. The Denim Skirt is one blue skirt with red and white trim, not three colours.
5. Recommended selling units: one item per selection for garments, bibs, hats and blankets; one matching pair for socks and booties; both pieces for an outfit; everything pictured for a bundle, with no colour choice. Anything not yet confirmed (selling unit, price per unit, bundle sizes, photo mapping) stays off sale until it is.
6. British English. New categories "Outfits & sets" and "Skirts & shorts". Descriptions begin with "Includes…" where that helps. Unverified materials removed. No manufacturer brands invented.

## The corrections

The reviewable change file is [catalogue-corrections/corrections.json](catalogue-corrections/corrections.json): one entry per product with its ID, web address, the name it is expected to have now, and the new values. Piece counts were counted from the photos.

| Web address (unchanged)         | Was                           | Becomes                                      | Category                   | One purchase includes                   |
| ------------------------------- | ----------------------------- | -------------------------------------------- | -------------------------- | --------------------------------------- |
| `animal-pajama-set`             | Animal Pajama Set             | Pink Christmas Animal Pyjama Set             | Sleepwear                  | 2 pieces: shirt and trousers            |
| `baby-bibs`                     | Baby Bibs                     | Baby Bib                                     | Accessories                | 1 bib, in the style selected            |
| `baby-bodysuit`                 | Baby Bodysuit                 | Bodysuits and Dungarees Bundle, 4 Pieces     | Bodysuits → Outfits & sets | 4 pieces: three bodysuits and dungarees |
| `baby-bodysuits-2`              | Baby Bodysuits                | Baby Bodysuit                                | Bodysuits                  | 1 item, in the colour selected          |
| `baby-hats-and-caps`            | baby hats and caps            | Baby Hat                                     | Accessories                | Off sale until photographed             |
| `baby-receiving-blankets`       | baby receiving blankets       | Baby Receiving Blanket                       | Accessories                | 1 item, in the colour selected          |
| `baby-shirts-and-rompers`       | baby shirts & rompers         | Baby Shirts and Rompers                      | Shirts                     | Off sale until photographed             |
| `baby-socks-and-booties`        | Baby Socks and Booties        | (same)                                       | Accessories                | Off sale until photographed             |
| `beige-trousers-outfit`         | Beige Trousers Outfit         | Pastel Check Shirt and Beige Trousers Outfit | Trousers → Outfits & sets  | 2 pieces: shirt and trousers            |
| `blue-drawstring-denim-shorts`  | Blue Drawstring Denim Shorts  | (same)                                       | Trousers → Skirts & shorts | Single garment                          |
| `bodysuit-collection`           | Bodysuit Collection           | Graphic Bodysuit Bundle, 4 Pieces            | Bodysuits                  | 4 bodysuits                             |
| `cream-mushroom-print-trousers` | Cream Mushroom-Print Trousers | (same)                                       | Trousers                   | Single garment                          |
| `denim-skirt`                   | Denim Skirt                   | Blue Denim Skirt with Red and White Trim     | Trousers → Skirts & shorts | Single garment                          |
| `everyday-leggings`             | Everyday Leggings             | Grey Everyday Leggings                       | Rompers → Trousers         | Single garment                          |
| `football-jersey`               | Football Jersey               | Lime Green Football Jersey                   | Shirts                     | Single garment                          |
| `gnome-footed-sleeper`          | Gnome Footed Sleeper          | Green Christmas Gnome Footed Sleeper         | Sleepwear                  | Single garment                          |
| `green-dinosaur-footed-sleeper` | Green Dinosaur Footed Sleeper | (same)                                       | Sleepwear                  | Single garment                          |
| `grinch-christmas-pajama`       | Grinch Christmas pajama       | Grinch Christmas Pyjama Set                  | Sleepwear                  | 2 pieces: top and trousers              |
| `hooded-bathrobe`               | Hooded Bathrobe               | Light Blue Truck-Print Hooded Bathrobe       | Accessories → Sleepwear    | Bathrobe with its tie belt              |
| `ivory-plush-zip-front-vest`    | Ivory Plush Zip-Front Vest    | Ivory Plush Zip-Front Gilet                  | Accessories → Outerwear    | Single garment                          |
| `multicolour-floral-skort`      | Multicolour Floral Skort      | Floral Skort                                 | Dresses → Skirts & shorts  | Single garment                          |
| `polka-dot-trousers-set`        | Polka-Dot Trousers Set        | Flamingo Top and Polka-Dot Trousers Set      | Trousers → Outfits & sets  | 2 pieces: top and trousers              |
| `red-occasion-dress`            | Red Occasion Dress            | Red Velvet-Look Occasion Dress               | Dresses                    | Single garment                          |
| `romper-collection`             | Romper Collection             | Bodysuit and Romper Bundle, 6 Pieces         | Rompers                    | 6 pieces: five bodysuits and a romper   |
| `sleeve-top`                    | Sleeve Top                    | "Take Me to Paris" Long-Sleeve Top           | Accessories → Shirts       | Single garment                          |
| `snowman-pajama-set`            | Snowman Pajama Set            | Reindeer Top and Snowman Trousers Pyjama Set | Sleepwear                  | 2 pieces: top and trousers              |
| `trouser-collection`            | Trouser Collection            | Straight-Leg Trousers Bundle, 2 Pairs        | Trousers                   | 2 pairs: beige and brown                |
| `trousers`                      | Trousers                      | Printed Trousers Bundle, 2 Pairs             | Trousers                   | 2 pairs                                 |
| `trousers-outfit`               | Trousers Outfit               | Check Shirt and Beige Trousers Outfit        | Trousers → Outfits & sets  | 2 pieces: shirt and trousers            |
| `trousers-outfit-2`             | Trousers Outfit               | Check Shirt and Brown Trousers Outfit        | Trousers → Outfits & sets  | 2 pieces: shirt and trousers            |
| `turquoise-trousers`            | Turquoise Trousers            | Unicorn Top and Turquoise Trousers Outfit    | Trousers → Outfits & sets  | 2 pieces: top and trousers              |
| `yellow-floral-dress`           | Yellow Floral Dress           | (same)                                       | Dresses                    | Single garment                          |

Also in the change file: a rewritten description and photo alt text for every product, material cleared on all 30 records that had one, and these colour labels.

- Capitalisation: PINK → Pink, RED → Red, "And light grey" → "Light grey".
- One item, not a choice: the outfits and multi-coloured garments now describe the whole item, for example "Orange and turquoise", "Red check and beige", "Multicolour floral", "Pale blue".
- Styles: bibs "Cream spotted bib" and "Pink bandana bib"; blankets "Sage green leaf print", "Pastel blue cloud print", "Oatmeal beige leaf print" and "Blush pink".

### On sale and in stock are separate

A variant has an "on sale" switch that is independent of its stock. Taking an option off sale leaves its SKU, its stock count, its stock history and every order that refers to it exactly as they were. The corrections script only ever uses that switch: it never zeroes, moves or adds up stock. No schema change was needed for this.

### Off sale until confirmed

11 of the 32 products are hidden, and 4 single options are off sale, until the owner confirms what is listed. Nothing is deleted.

| What                                     | Off sale because                                                                                                |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Baby Hat                                 | Nine hats pictured; options are Cream, Pink, White. No option can be matched to one pictured hat.               |
| Baby Socks and Booties                   | The only option is White; nine pairs pictured, none white.                                                      |
| Baby Shirts and Rompers                  | One "Cream" option; six garments pictured.                                                                      |
| Baby Bib                                 | Selling unit and price per bib unconfirmed; photo mapping made by colour only; "White" matches no pictured bib. |
| Baby Receiving Blanket                   | Selling unit and price per blanket unconfirmed; "Cream" matches two pictured blankets; dimensions not recorded. |
| Baby Bodysuit (`baby-bodysuits-2`)       | Selling unit unconfirmed; "Pastel blue" matches two pictured bodysuits.                                         |
| Bodysuits and Dungarees Bundle, 4 Pieces | Not confirmed that every garment is the recorded size.                                                          |
| Graphic Bodysuit Bundle, 4 Pieces        | Same; and three of its four colour options are duplicates.                                                      |
| Bodysuit and Romper Bundle, 6 Pieces     | Not confirmed that every garment is the recorded size.                                                          |
| Printed Trousers Bundle, 2 Pairs         | Same.                                                                                                           |
| Straight-Leg Trousers Bundle, 2 Pairs    | Same; its old description said the pairs were "shown in different sizes".                                       |

The blanket keeps its two age sizes for now. They are to be replaced by measurements only once the actual dimensions, and which stock is which size, are supplied.

To put a product back on sale: confirm the points above, correct its record if needed, and switch it on in admin.

### Staff reconciliation: duplicate and unidentified options

These 12 options go off sale and keep their stock. The script prints this table with the real quantities when it is run without `--apply`; the quantities are staff-only and were not read from the deployed catalogue. Moving stock to the kept option is a staff decision made by hand with a stock adjustment, never by the script.

| SKU off sale                      | Size   | Quantity         | Proposed option to keep selling |
| --------------------------------- | ------ | ---------------- | ------------------------------- |
| DENIM-SKIRT-RED-23Y               | 2-3Y   | from the dry run | DENIM-SKIRT-BLUE-23Y            |
| DENIM-SKIRT-WHITE-23Y             | 2-3Y   | from the dry run | DENIM-SKIRT-BLUE-23Y            |
| DENIM-SKIRT-RED-34Y               | 3-4Y   | from the dry run | DENIM-SKIRT-BLUE-34Y            |
| DENIM-SKIRT-WHITE-34Y             | 3-4Y   | from the dry run | DENIM-SKIRT-BLUE-34Y            |
| BODYSUIT-COLLECTION-GREY-1824M    | 18-24M | from the dry run | BODYSUIT-COLLECTION-CREAM-1824M |
| BODYSUIT-COLLECTION-ORANGE-1824M  | 18-24M | from the dry run | BODYSUIT-COLLECTION-CREAM-1824M |
| BODYSUIT-COLLECTION-WHITE-1824M   | 18-24M | from the dry run | BODYSUIT-COLLECTION-CREAM-1824M |
| TROUSER-COLLECTION-BROWN-1824M    | 18-24M | from the dry run | TROUSER-COLLECTION-BEIGE-1824M  |
| BABY-BIBS-WHITE-03M               | 0-3M   | from the dry run | None: off sale until identified |
| BABY-RECEIVING-BLANKETS-CREAM-03M | 0-3M   | from the dry run | None: off sale until identified |
| BABY-RECEIVING-BLANKETS-CREAM-36M | 3-6M   | from the dry run | None: off sale until identified |
| BABY-BODYSUITS-2-PASTELBLUE-36M   | 3-6M   | from the dry run | None: off sale until identified |

The kept options are relabelled "Blue with red and white trim", "Assorted colours" and "Beige and brown".

## Choosing a style

The shop already offers a product's options as a list under "Colour". Two small changes in the website make a style choice clear, with no change to the database:

- A photo belongs to an option when its alt text is the option's label, or starts with the label followed by punctuation ("Pink bandana bib, with a popper fastening." belongs to "Pink bandana bib"). See `apps/web/lib/option-photos.ts`.
- When a product has such photos, the list is headed "Style" and picking an option shows its photo. An option with no photo of its own shows the main photo, never another option's.

Six interim style photos, cropped from the existing assortment photos, are in [catalogue-corrections/style-photos](catalogue-corrections/style-photos): two bibs and four blankets, named for `catalogue:images import`. They should be replaced by a separate photo of each item, taken with the same lighting and background; the group photo can stay as an extra image.

## Applying it

Run by the owner, against staging first. Each step can be repeated safely.

1. Deploy the website change.
2. `pnpm --filter @bambino/api catalogue:corrections` shows every change and the reconciliation table, and writes nothing.
3. `pnpm --filter @bambino/api catalogue:corrections --apply` writes the changes in one transaction.
4. Optional, once the bib and blanket mappings are confirmed: `pnpm --filter @bambino/api catalogue:images import ../../docs/catalogue-corrections/style-photos`, then step 3 again to label the photos.

The script refuses to touch a product whose name has changed since this review, and stops without writing if prices, stock, SKUs, IDs or web addresses would differ afterwards.

## Schema changes

None are required. Three optional ones would make this sturdier later:

- A nullable option label on `product_images`, so a photo is tied to an option by a field and not by its alt text, with a matching control in admin.
- A nullable "included" text on `products`, shown as its own row on the product page, in place of the "Includes…" sentence in the description.
- Dimensions for blankets. Sizes are age ranges today; showing a blanket's measurements needs either new size rows or a field.

## Verification

On a throwaway local database holding a copy of the 32 products, 80 variants and 32 photos, with the website and API run from a local production build. Stock counts were invented, since the real ones are staff-only.

Before the corrections, a guest put a red skirt, a pink bib and the turquoise outfit in a bag, and a signed-in customer bought and paid for a red skirt with a test wallet. Then the corrections were applied (193 changes; a second run found nothing to change) and the whole database was compared row by row:

- All 424 variants in the database (the 80 from the catalogue and the seed data), including the 12 taken off sale: same ID, product, SKU, size, price and currency.
- All 424 stock rows: same variant, location, on-hand and reserved quantities. Stock movements, the order, its order line and cart rows: identical.
- The order line still reads "Denim Skirt", DENIM-SKIRT-RED-34Y, Red, RF 8,000, and the customer's order page shows it as bought.
- Products: same IDs and web addresses; 27 renamed, 11 hidden.

In the browser, at 1440 and 390 pixels wide:

- The guest's bag drops the red skirt and the bib, keeps the outfit (subtotal RF 15,000, one item), and says: "Blue Denim Skirt with Red and White Trim is no longer available and was removed from your bag." and "An item is no longer available and was removed from your bag." The bag stored on the device holds one line afterwards.
- Signing in with that bag puts only the outfit in the account bag, with the same notices at checkout. Adding the red skirt directly through the API is refused: "This item is not available."
- The skirt page offers two sizes and no colour choice. Hidden products show "We couldn't find that page. It may have moved, or the product is no longer available." and offer nothing to buy.
- No sideways scrolling.

The repository's browser journeys were also run against the production build on a fresh seed database: see the result reported with this change.

## Unresolved

1. **Selling units and price per unit.** "Includes 1 bib", "1 blanket", "1 bodysuit", "1 hat" and "1 matching pair" follow the recommended selling units. The owner has not confirmed that each price and stock count is for one item. These products are off sale.
2. **Bundle sizes.** Not confirmed that every garment in each of the five bundles is the recorded size. The bundles are off sale.
3. **Photo mappings.** The cream and pink bibs and four blanket prints were matched to the group photo by colour. Every other assortment option has no mapping. Separate photos are needed for each selectable item.
4. **Blanket dimensions** and which stock is which size.
5. **Duplicate SKU stock** on the deployed catalogue: unknown until the dry run is read there.
6. **Notice wording.** When one option of a product goes off sale, the bag notice names the product, not the option ("Blue Denim Skirt… is no longer available") although the skirt itself is still sold. Naming the option needs a small API change.
7. **Baby Bodysuit (`baby-bodysuits-2`)** is also marked subscription-only.
8. **Material** is blank on every product until confirmed. **Brand** stays "Bambino" everywhere; the football emblem and the Grinch name are still open questions.
9. **Judgement calls to confirm:** bathrobe moved to Sleepwear; "Vest" renamed "Gilet"; the four-piece bundle placed in Outfits & sets; which option each consolidation keeps.
10. **Subscription flags** were not changed.

## Owner checklist

- [ ] Confirm one selection is one item, at the listed price, for bibs, blankets, bodysuits, hats, and socks and booties (one pair).
- [ ] Confirm each bundle's contents, and whether every garment in it is the recorded size.
- [ ] Photograph each selectable item on its own and say which option each photo is.
- [ ] Supply blanket measurements and which stock is which size.
- [ ] Read the reconciliation table from the dry run and decide, per SKU, whether staff move its stock to the kept option.
- [ ] Confirm or correct materials, the brand shown, and use of the Grinch name.
- [ ] Confirm the judgement calls in "Unresolved" item 9.
- [ ] When ready: apply on staging, check, then switch confirmed products back on in admin.
