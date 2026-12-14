import { GENERIC_DESCRIPTION } from "@/data/constants";
import { orderRules, orderUnit } from "@/lib/catalog-order";
import { formatPrice } from "@/lib/format";
import { getSiteUrl, SITE_NAME, toAbsoluteUrl } from "@/lib/site";

export const HOME_TITLE =
  "Maran Farms | Napier Grass, Day-Old Chicks & Small Pets — Karur, Tamil Nadu";
export const HOME_DESCRIPTION =
  "Maran Farms in Pallamaruthapatti, Karur grows Napier grass sticks, farm-fresh day-old chicks, and small pets. Ask about delivery and availability on WhatsApp.";

export const DEFAULT_OG_IMAGE = "/images/logo.png";

export function canonicalUrl(path = "/") {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  if (normalized === "/") return getSiteUrl();
  return `${getSiteUrl()}${normalized.replace(/\/$/, "")}`;
}

export function productImageAlt(name) {
  return `${name} – Maran Farms, Karur`;
}

export function categoryImageAlt(name) {
  return `${name} from Maran Farms, Karur`;
}

export function productMetaDescription(product, guide) {
  if (product?.description?.trim()) return product.description.trim();
  if (guide?.metaDescription) return guide.metaDescription;
  return GENERIC_DESCRIPTION;
}

export function productPageTitle(product) {
  const { paise } = orderRules(product);
  const price = paise ? ` – ${formatPrice(paise / 100)} per ${orderUnit(product, 1)}` : "";
  return `${product.name}${price} | Maran Farms, Karur`;
}

export function categoryPageTitle(category) {
  return `${category.name} Online | Maran Farms, Karur`;
}

export function pageMetadata({
  title,
  description,
  path,
  image,
  type = "website",
  noindex = false,
}) {
  const url = canonicalUrl(path);
  const ogImage = toAbsoluteUrl(image || DEFAULT_OG_IMAGE);
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    robots: noindex
      ? { index: false, follow: false }
      : { index: true, follow: true },
    openGraph: {
      title,
      description,
      url,
      siteName: SITE_NAME,
      locale: "en_IN",
      type,
      images: [{ url: ogImage, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  };
}
