/**
 * The age span a set of size codes covers (0-3M, 18-24M, 2-3Y…), and the words used for it in titles and
 * descriptions. Titles say what is actually in stock, so they widen by themselves when older sizes arrive.
 */
export interface AgeSpan {
  /** In months. */
  from: number;
  to: number;
}

/** The months a size code covers, or undefined for a code that is not an age range. */
export function sizeMonths(code: string): AgeSpan | undefined {
  const match = /^(\d+)-(\d+)([MY])$/.exec(code);
  if (!match) return undefined;
  const unit = match[3] === 'Y' ? 12 : 1;
  return { from: Number(match[1]) * unit, to: Number(match[2]) * unit };
}

/** The span from the youngest to the oldest of these sizes. */
export function ageSpan(codes: Iterable<string>): AgeSpan | undefined {
  let span: AgeSpan | undefined;
  for (const code of codes) {
    const months = sizeMonths(code);
    if (!months) continue;
    span = span ? { from: Math.min(span.from, months.from), to: Math.max(span.to, months.to) } : months;
  }
  return span;
}

function years(span: AgeSpan): [number, number] {
  return [Math.floor(span.from / 12), Math.ceil(span.to / 12)];
}

/** For titles: "0–24 Months", "2–5 Years". Months up to two years, years beyond. */
export function spanTitle(span: AgeSpan): string {
  if (span.to <= 24) return `${span.from}–${span.to} Months`;
  const [from, to] = years(span);
  return `${from}–${to} Years`;
}

/** For sentences: "0 to 24 months", "2 to 5 years". */
export function spanProse(span: AgeSpan): string {
  if (span.to <= 24) return `${span.from} to ${span.to} months`;
  const [from, to] = years(span);
  return `${from} to ${to} years`;
}

/**
 * Who the clothes are for, from the span, in the shop's own age words: "Newborn" (up to 3 months), "Baby" (up to
 * 2 years, which includes the toddler sizes 12 to 24 months), "Little Kids" (2 to 5 years), "Kids", "Teen". So:
 * "Baby & Little Kids", "Baby & Kids", "Kids & Teen" as older sizes are stocked.
 */
export function spanAudience(span: AgeSpan): string {
  const groups: string[] = [];
  if (span.from < 24) groups.push(span.to <= 3 ? 'Newborn' : 'Baby');
  const kids = span.to > 60 && span.from < 156;
  // "Little Kids & Kids" reads badly: with kids' sizes stocked too, "Kids" covers both.
  if (span.to > 24 && span.from < 60 && !kids) groups.push('Little Kids');
  if (kids) groups.push('Kids');
  if (span.to > 156) groups.push('Teen');
  if (groups.length <= 2) return groups.join(' & ');
  return `${groups[0]} to ${groups[groups.length - 1]}`;
}
