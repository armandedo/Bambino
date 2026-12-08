import type { Metadata } from 'next';
import { FitWizard } from '@/components/sizing/fit-wizard';
import { loadShopIndex } from '@/lib/shop-index-server';
import { fitMetadata } from '@/lib/shop-seo';

export async function generateMetadata(): Promise<Metadata> {
  return fitMetadata(await loadShopIndex());
}

export default function FitPage() {
  return (
    <div className="retail-narrow">
      <h1 className="text-xl font-semibold md:text-2xl">Find a size</h1>
      <p className="mt-1 mb-5 text-sm text-foreground-muted">
        About two minutes. We compare your child’s age, height and weight with our size chart and explain the
        recommendation.
      </p>
      <FitWizard />
    </div>
  );
}
