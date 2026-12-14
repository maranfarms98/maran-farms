"use client";

import Link from "next/link";
import { CatalogImage } from "@/components/ui/catalog-image";
import {
  Check,
  CircleAlert,
  Share2,
} from "lucide-react";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { productImageAlt } from "@/lib/seo";
import { useEffect, useMemo, useRef, useState } from "react";
import { GENERIC_DESCRIPTION } from "@/data/constants";
import { ProductBadge } from "@/components/ui/product-badge";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import { TamilCaption } from "@/components/ui/tamil-caption";
import { ProductCard } from "@/components/product/product-card";
import { ProductOverview } from "@/components/product/product-overview";
import { useCart } from "@/context/cart-context";
import { useToast } from "@/context/toast-context";
import { formatPrice } from "@/lib/format";
import { minimumOrderText, orderRules, orderUnit, quantityError } from "@/lib/catalog-order";
import { trackStorefront } from "@/lib/storefront-events";
import { Pressable } from "@/components/motion/pressable";

export function ProductPageClient({
  product,
  category,
  related,
  guide,
  crumbs,
}) {
  const { getQuantity, addItem, setQuantity, setOrderDrawerOpen, hydrated } = useCart();
  const { toast } = useToast();
  const cartQty = getQuantity(product.id);
  const rules = orderRules(product);
  const inCart = cartQty > 0;
  const [enteredQty, setQty] = useState(null);
  const [cartDraft, setCartDraft] = useState(null);
  const qty = inCart
    ? (cartDraft?.quantity === cartQty ? cartDraft.raw : String(cartQty))
    : (enteredQty ?? String(rules.min));
  const error = quantityError(qty, rules);
  const viewed = useRef(null);
  useEffect(() => {
    if (viewed.current === product.id) return;
    viewed.current = product.id;
    trackStorefront("product-view", product, "product");
  }, [product]);
  const [activeImage, setActiveImage] = useState(product.image);

  // Catalog uses a single Storage/DB image today; thumbs appear only if more are added later.
  const thumbs = useMemo(() => {
    return product.image ? [product.image] : [];
  }, [product.image]);

  const outOfStock = !rules.available;
  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast("Product page link copied to clipboard!");
    } catch {
      toast("Unable to copy link");
    }
  };

  function changeQuantity(raw) {
    if (!inCart) {
      setQty(raw);
      return;
    }
    if (quantityError(raw, rules)) {
      setCartDraft({ raw, quantity: cartQty });
      return;
    }
    setCartDraft(null);
    setQuantity(product.id, Number(raw));
  }

  const handleAdd = () => {
    if (inCart) {
      setOrderDrawerOpen(true);
      return;
    }
    const addError = addItem(product, Number(qty), "product", { merge: false });
    if (addError) {
      toast(addError);
      return;
    }
    setQty(null);
    setCartDraft(null);
    setOrderDrawerOpen(true);
  };

  return (
    <div className="container-farm pt-[calc(6rem+env(safe-area-inset-top,0px))] pb-16 md:pt-28">
      {crumbs?.length ? (
        <div className="mb-3 md:mb-6 lg:mb-8">
          <Breadcrumbs items={crumbs} />
          <Link className="focus-ring inline-flex min-h-11 items-center text-sm text-farm-green underline lg:hidden" href={category ? `/category/${category.slug}` : "/#harvest-paths"}>Back to {category?.name || "products"}</Link>
        </div>
      ) : null}

      <div className="grid items-start gap-6 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-6">
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-farm-warm md:aspect-square lg:-ml-4 lg:aspect-auto lg:min-h-[32rem] lg:rounded-none">
            <CatalogImage
              src={activeImage}
              alt={activeImage ? productImageAlt(product.name) : ""}
              fill
              preload
              className="object-cover"
              sizes="(max-width:1024px) 100vw, 50vw"
            />
            <div className="absolute top-3 left-3 flex max-w-[calc(100%-1.5rem)] flex-col items-start gap-1.5">
              <ProductBadge type={product.badge} />
            </div>
          </div>
          {thumbs.length > 1 && (
            <div className="mt-3 flex gap-2">
              {thumbs.map((src) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setActiveImage(src)}
                  className={`focus-ring relative size-16 overflow-hidden rounded-xl ${
                    activeImage === src
                      ? "ring-2 ring-farm-green"
                      : "opacity-80 hover:opacity-100"
                  }`}
                >
                  <CatalogImage
                    src={src}
                    alt={productImageAlt(product.name)}
                    fill
                    className="object-cover"
                    sizes="64px"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-6">
          <div className="lg:sticky lg:top-24 flex flex-col lg:rounded-[2rem] lg:border lg:border-farm-green-dark/8 lg:bg-farm-warm lg:p-8 lg:shadow-soft">
            <p className="text-eyebrow text-farm-green">{category?.name || "Product"}</p>
            <div className="mt-1 flex items-start justify-between gap-3">
              <h1 className="font-heading text-2xl leading-tight text-farm-green-dark sm:text-3xl lg:text-4xl">
                {product.name}
              </h1>
              <button
                type="button"
                aria-label="Share product"
                onClick={share}
                className="focus-ring flex size-11 shrink-0 items-center justify-center rounded-full border border-farm-green-dark/10 text-farm-green hover:bg-farm-accent-light"
              >
                <Share2 className="size-4" />
              </button>
            </div>
            <TamilCaption className="mt-1">{product.tamilName}</TamilCaption>

            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 lg:mt-6 lg:items-end lg:justify-between lg:rounded-2xl lg:bg-farm-cream lg:p-4">
              <p className="font-heading text-2xl text-farm-green lg:text-3xl">
                {rules.paise ? formatPrice(rules.paise / 100) : "Price unavailable"}
                <span className="ml-1.5 font-sans text-sm font-normal text-farm-sage lg:ml-0 lg:block">{rules.paise ? `per ${orderUnit(product, 1)}` : ""}</span>
              </p>
              {outOfStock ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-farm-sage/15 px-2.5 py-1 text-xs font-semibold text-farm-sage">
                  <CircleAlert className="size-3.5" />
                  Out of Stock
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-farm-green/10 px-2.5 py-1 text-xs font-semibold text-farm-green">
                  <Check className="size-3.5" />
                  In Stock
                </span>
              )}
            </div>

            <p className="mt-2 text-sm font-medium text-farm-green-dark">{minimumOrderText(product)}</p>

            <p className="order-last mt-4 text-sm leading-relaxed text-farm-sage lg:order-none lg:mt-5 lg:text-base">
              {product.description || GENERIC_DESCRIPTION}
            </p>
            {(!outOfStock || inCart) && (
              <div className="my-4 space-y-3 border-y border-farm-green-dark/8 py-4 lg:mt-6 lg:mb-0 lg:border-0 lg:py-0">
                {!outOfStock && (
                  <>
                    <p className="text-sm font-semibold text-farm-green-dark">
                      {inCart ? "Cart quantity" : `Quantity in ${orderUnit(product, 2)}`}
                    </p>
                    <QuantityStepper stretchDesktop value={qty} onChange={changeQuantity} rules={rules} />
                  </>
                )}
                <Pressable
                  type="button"
                  disabled={!hydrated || (!inCart && !!error)}
                  onClick={handleAdd}
                  className="focus-ring inline-flex min-h-12 w-full items-center justify-center rounded-full bg-farm-green px-4 text-sm font-semibold text-farm-green-light disabled:opacity-50"
                >
                  {inCart ? "View cart" : "Add to cart"}
                </Pressable>
              </div>
            )}

          </div>
        </div>
      </div>

      <ProductOverview product={product} guide={guide} />

      {related.length > 0 && (
        <section className="mt-12 lg:mt-16">
          <h2 className="font-heading text-2xl text-farm-green-dark">
            Related Products
          </h2>
          <TamilCaption className="mt-1">
            தொடர்புடைய பொருட்கள்
          </TamilCaption>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 lg:gap-5">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} compact />
            ))}
          </div>
        </section>
      )}

    </div>
  );
}
