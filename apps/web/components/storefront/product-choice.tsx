'use client';

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

interface ProductChoice {
  /** The colour or style picked on this product page. */
  option: string;
  setOption: (option: string) => void;
}

const Context = createContext<ProductChoice | null>(null);

/** Shares the picked colour or style between the option picker and the photos on a product page. */
export function ProductChoiceProvider({ children }: { children: ReactNode }) {
  const [option, setOption] = useState('');
  const value = useMemo(() => ({ option, setOption }), [option]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

/** Null outside a product page (the quick options panel), where there are no photos to switch. */
export function useProductChoice(): ProductChoice | null {
  return useContext(Context);
}
