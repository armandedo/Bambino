/**
 * Which photo shows a given option of a product (a colour or a named style).
 *
 * A photo belongs to an option when its description is the option's label, or starts with the label followed by
 * punctuation: "Pink bandana bib, with a popper fastening." is the photo of the option "Pink bandana bib". A
 * description that merely begins with the same word ("Blue denim skirt" for the colour "Blue") is not tied to
 * it. Returns -1 when no photo is tied to the option, so the caller keeps showing what it was showing.
 */
export function optionPhotoIndex(images: readonly { altText: string }[], option: string): number {
  const label = option.trim().toLowerCase();
  if (!label) return -1;
  return images.findIndex((image) => {
    const text = image.altText.trim().toLowerCase();
    if (!text.startsWith(label)) return false;
    const next = text.charAt(label.length);
    return next === '' || /[,.:;]/.test(next);
  });
}

/** Options are called styles, not colours, once any of them has its own photo. */
export function hasOptionPhotos(images: readonly { altText: string }[], options: readonly string[]): boolean {
  return options.some((option) => optionPhotoIndex(images, option) >= 0);
}
