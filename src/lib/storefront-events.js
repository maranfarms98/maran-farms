import { track } from "@vercel/analytics";

export function trackStorefront(event, product, source) {
  track(event, {
    device: window.matchMedia("(max-width: 767px)").matches ? "mobile" : "desktop",
    route: window.location.pathname,
    category: product?.categorySlug || product?.categoryId || "",
    productId: product?.id || "",
    source,
  });
}
