import { jsonLdText } from '@/lib/structured-data';

type Json = Record<string, unknown>;

/**
 * Structured data for search engines. A JSON-LD block is data, not a script the browser runs, so the page's
 * Content-Security-Policy does not apply to it; "<" is escaped so no value can end the tag.
 */
export function JsonLd({ data }: { data: Json | Json[] }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdText(data) }} />;
}
