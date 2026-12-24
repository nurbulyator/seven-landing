"use client";

import { useCallback, useMemo } from "react";

import { productBlockSelectors, ProductPageView } from "@/components/site/product-page";
import { productsContent, productWithPictures, type ProductsContent } from "@/site/content/products";
import { applyOverrides } from "@/site/sections/paths";

import { PreviewFocusStyle, usePreviewDraft } from "../use-preview";

/** One product page from the draft the CMS beside it posts; see `usePreviewDraft`. */
export function ProductPreview({ slug, category, direction, initial }: { slug: string; category: string; direction: string; initial: ProductsContent }) {
  const render = useCallback(
    ({ values, pictures }: { values: Record<string, string>; pictures?: Record<string, string> }): ProductsContent => ({ ...applyOverrides(productsContent, values), pictures: pictures ?? initial.pictures }),
    [initial.pictures],
  );
  const selectors = useMemo(() => productBlockSelectors(slug, initial.pages[slug]), [slug, initial]);
  const content = usePreviewDraft(initial, render, selectors);
  const page = productWithPictures(slug, content.pages[slug], content.pictures);
  return (
    <>
      <PreviewFocusStyle />
      <ProductPageView slug={slug} page={page} category={category} direction={direction} />
    </>
  );
}
