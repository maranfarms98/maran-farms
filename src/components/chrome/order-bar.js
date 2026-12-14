"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CatalogImage } from "@/components/ui/catalog-image";
import { ShoppingBag, X } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { trackStorefront } from "@/lib/storefront-events";
import { useCart } from "@/context/cart-context";
import { formatPrice } from "@/lib/format";
import { minimumOrderText, orderRules, orderUnit, quantityError } from "@/lib/catalog-order";
import { Drawer } from "@/components/ui/drawer";
import { OrderInquiry } from "@/components/ui/order-inquiry";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import { useIsMobile } from "@/hooks/use-media";

function CartContents({ close, lines, uniqueCount, hydrated, setQuantity, removeItem, setReviewedProducts }) {
  const { user, hydrated: authHydrated } = useAuth();
  const [result, setResult] = useState(null);
  const [attempt, retry] = useState(0);
  const [drafts, setDrafts] = useState({});
  const ids = JSON.stringify(lines.map(({ product }) => product.id).sort());
  const requestKey = `${ids}:${attempt}`;

  useEffect(() => {
    const productIds = JSON.parse(ids);
    if (!hydrated || !productIds.length) return;
    const controller = new AbortController();
    let active = true;
    const timeout = window.setTimeout(() => controller.abort(), 10000);
    const requests = [];
    for (let offset = 0; offset < productIds.length; offset += 50) {
      requests.push(fetch("/api/products/cart-review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(productIds.slice(offset, offset + 50)),
        signal: controller.signal,
      }).then(async (response) => {
        if (!response.ok) throw new Error("Catalog unavailable");
        return (await response.json()).products;
      }));
    }
    Promise.all(requests).then((batches) => {
      if (!active) return;
      const products = new Map(productIds.map((id) => [id, null]));
      for (const product of batches.flat()) products.set(product.id, product);
      setResult({ key: requestKey, products });
      setReviewedProducts(products);
    }).catch(() => {
      if (active) setResult({ key: requestKey, error: true });
    }).finally(() => window.clearTimeout(timeout));
    return () => {
      active = false;
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [hydrated, ids, requestKey, setReviewedProducts]);

  const review = result?.key === requestKey ? result : null;
  const currentLines = lines.map(({ product: saved, quantity }) => {
    const latest = review?.products?.get(saved.id);
    const product = latest || saved;
    const rules = orderRules(product);
    const value = drafts[saved.id]?.saved === quantity ? drafts[saved.id].raw : String(quantity);
    const error = quantityError(value, rules);
    const changed = !!latest && (
      latest.price !== saved.price ||
      rules.min !== orderRules(saved).min ||
      orderUnit(latest, 1) !== orderUnit(saved, 1) ||
      (saved.trackInventory != null &&
        (latest.trackInventory !== saved.trackInventory || latest.stockQty !== saved.stockQty))
    );
    return { product, saved, quantity, rules, value, error, changed, missing: latest === null };
  });

  const validLines = currentLines.filter(({ missing, error }) => !missing && !error);
  const subtotalPaise = validLines.reduce((sum, { rules, quantity }) => sum + rules.paise * quantity, 0);
  const canOrder = !!review?.products && validLines.length === lines.length &&
    !currentLines.some(({ changed }) => changed) && Number.isSafeInteger(subtotalPaise);

  function closeForNavigation() {
    // Replace the drawer entry so Back returns to the page that opened it.
    const state = { ...window.history.state };
    delete state.maranDrawer;
    window.history.replaceState(state, "");
    close();
  }

  return (
    <>
      <div className="flex items-center justify-between gap-3 border-b border-farm-green-dark/10 px-5 py-3">
        <div>
          <h2 className="font-heading text-2xl text-farm-green-dark">Your cart</h2>
          <p className="hidden text-sm text-farm-sage md:block">{uniqueCount} {uniqueCount === 1 ? "product" : "products"}</p>
        </div>
        <button type="button" aria-label="Close cart" className="focus-ring flex size-11 shrink-0 items-center justify-center rounded-full text-farm-green" onClick={close}>
          <X className="size-5" />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 md:flex md:flex-col md:overflow-hidden md:p-0">
        {!hydrated && <p role="status">Loading your cart…</p>}
        {hydrated && lines.length === 0 && (
          <div className="rounded-2xl bg-farm-warm p-5 text-center md:m-5">
            <ShoppingBag className="mx-auto size-8 text-farm-sage" aria-hidden />
            <h3 className="font-heading mt-3 text-xl text-farm-green-dark">Your cart is empty</h3>
            <Link
              href="/#harvest-paths"
              replace
              onNavigate={closeForNavigation}
              className="focus-ring mt-2 inline-flex min-h-11 items-center underline"
            >
              Shop products
            </Link>
          </div>
        )}
        {lines.length > 0 && (
          <>
            <div className="md:min-h-0 md:flex-1 md:overflow-y-auto md:overscroll-contain md:p-5">
              {!review && <p role="status" className="mb-3 text-sm">Checking current prices and availability…</p>}
              {review?.error && (
                <div role="status" className="mb-3 text-sm">
                  Couldn’t check current availability. Your items are still in the cart.
                  <button type="button" className="focus-ring block min-h-11 underline" onClick={() => retry(attempt + 1)}>Retry catalog check</button>
                </div>
              )}
              <ul className="space-y-3">
                {currentLines.map(({ product, saved, quantity, rules, value, error, changed, missing }) => (
                  <li key={product.id} className="rounded-2xl border border-farm-green-dark/10 bg-farm-warm p-3">
                    <div className="flex items-start gap-3">
                      {product.image && (
                        <div className="relative size-14 shrink-0 overflow-hidden rounded-lg">
                          <CatalogImage src={product.image} alt="" fill sizes="56px" className="object-cover" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="break-words font-semibold text-farm-green-dark">{product.name}</p>
                        <p className="text-sm text-farm-sage">
                          {rules.paise ? `${formatPrice(rules.paise / 100)} per ${orderUnit(product, 1)}` : "Price unavailable"}
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-label={`Remove ${product.name}`}
                        className="focus-ring -mr-1 flex size-11 shrink-0 items-center justify-center rounded-full text-farm-green"
                        onClick={() => {
                          setDrafts((previous) => {
                            const next = { ...previous };
                            delete next[product.id];
                            return next;
                          });
                          removeItem(product.id);
                        }}
                      >
                        <X className="size-4" />
                      </button>
                    </div>
                    <p className="mt-2 text-xs text-farm-sage">{minimumOrderText(product)}</p>
                    <p className="mt-1 text-sm text-farm-green-dark">{quantity} {orderUnit(product, quantity)}</p>
                    {missing || !rules.available ? (
                      <p role="status" className="mt-2 text-sm font-semibold text-farm-accent-dark">Unavailable to order. You can remove this item.</p>
                    ) : (
                      <div className="mt-2 flex flex-wrap items-start justify-between gap-2">
                        <QuantityStepper
                          label={`${product.name} quantity`}
                          value={value}
                          rules={rules}
                          onChange={(raw) => {
                            const next = quantityError(raw, rules) ? quantity : Number(raw);
                            setDrafts((previous) => ({ ...previous, [product.id]: { raw, saved: next } }));
                            if (next !== quantity) setQuantity(product.id, next);
                          }}
                        />
                        {!error && <p className="font-semibold text-farm-green-dark">{formatPrice(rules.paise * quantity / 100)}</p>}
                      </div>
                    )}
                    {changed && (
                      <div className="mt-2 text-sm text-farm-green-dark">
                        <p>Catalog details changed. Review the current price, minimum and quantity above.</p>
                        {saved.price !== product.price && <p>Previous unit price {formatPrice(saved.price)}</p>}
                        {product.trackInventory && <p>{product.stockQty} {orderUnit(product, product.stockQty)} available</p>}
                        {!missing && !error && (
                          <button type="button" className="focus-ring min-h-11 underline" onClick={() => setQuantity(product.id, quantity, product)}>
                            Accept updated details
                          </button>
                        )}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-4 space-y-3 border-t border-farm-green-dark/10 pt-4 md:mt-0 md:max-h-[65%] md:overflow-y-auto md:overscroll-contain md:p-5">
              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-farm-green-dark">Items subtotal{validLines.length !== lines.length ? " (orderable lines)" : ""}</span>
                  <strong className="font-heading text-2xl text-farm-green">{Number.isSafeInteger(subtotalPaise) ? formatPrice(subtotalPaise / 100) : "Unavailable"}</strong>
                </div>
                <p className="text-sm text-farm-sage">Delivery confirmed separately</p>
              </div>
              {canOrder && authHydrated && (
                <Link
                  href={user ? "/checkout" : "/login?redirect=/checkout"}
                  replace
                  onNavigate={() => {
                    trackStorefront("checkout-start", currentLines.length === 1 ? currentLines[0].product : null, "cart");
                    closeForNavigation();
                  }}
                  className="focus-ring flex min-h-12 items-center justify-center rounded-full bg-farm-green px-3 text-center text-sm font-semibold text-farm-green-light"
                >
                  Proceed to checkout
                </Link>
              )}
              <OrderInquiry lines={validLines} source="cart" disabled={!canOrder} secondary />

            </div>
          </>
        )}
      </div>
    </>
  );
}

export function OrderBar() {
  const isMobile = useIsMobile();
  const { orderDrawerOpen, setOrderDrawerOpen, ...cart } = useCart();

  const close = () => setOrderDrawerOpen(false);
  return (
    <Drawer open={orderDrawerOpen} onClose={close} label="Your cart" placement={isMobile ? "bottom" : "right"} className="md:max-w-80 md:backdrop:bg-farm-green-dark/45 md:backdrop:backdrop-blur-[2px]" closeOnBack>
      {orderDrawerOpen && <CartContents close={close} {...cart} />}
    </Drawer>
  );
}
