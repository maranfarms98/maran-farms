"use client";

import { CatalogImage } from "@/components/ui/catalog-image";
import Link from "next/link";
import { Heart } from "lucide-react";
import { motion } from "framer-motion";
import { ProductBadge, tagSizeClass } from "@/components/ui/product-badge";
import { minimumOrderText, orderRules, orderUnit } from "@/lib/catalog-order";
import { useToast } from "@/context/toast-context";
import { useCart } from "@/context/cart-context";
import { useFavorites } from "@/context/favorites-context";
import { formatPrice } from "@/lib/format";
import { productImageAlt } from "@/lib/seo";
import { useMotionAllowed } from "@/components/motion/motion-provider";

export function ProductCard({ product, compact = false, teaser = false }) {
  const { getQuantity, addItem, hydrated, setOrderDrawerOpen } = useCart();
  const { toast } = useToast();
  const { isFavorite, toggleFavorite } = useFavorites();
  const motionAllowed = useMotionAllowed();
  const qty = getQuantity(product.id);
  const inCart = qty > 0;
  const fav = isFavorite(product.id);
  const light = teaser || compact;
  const rules = orderRules(product);
  const outOfStock = !rules.available;

  return (
    <motion.article
      layout
      whileHover={
        motionAllowed
          ? { y: -4, boxShadow: "0 24px 60px rgba(45, 90, 61, 0.12)" }
          : undefined
      }
      transition={{ type: "spring", stiffness: 380, damping: 28 }}
      className={`group relative flex h-full flex-col overflow-hidden bg-farm-warm ${
        compact ? "rounded-2xl lg:rounded-3xl" : "rounded-3xl"
      } ${
        inCart
          ? "shadow-elevated ring-2 ring-farm-accent"
          : "shadow-soft"
      }`}
    >
      <Link href={`/product/${product.id}`} className="relative block">
        <div
          className={`relative overflow-hidden ${compact ? "aspect-[4/3] lg:aspect-[4/5]" : light ? "aspect-square" : "aspect-[4/5]"}`}
        >
          <CatalogImage
            src={product.image}
            alt={productImageAlt(product.name)}
            fill
            className="object-cover transition duration-500 group-hover:scale-105"
            sizes="(max-width:768px) 50vw, 25vw"
          />
          {!teaser && (
            <>
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-farm-green-dark/50 via-transparent to-transparent opacity-0 transition group-hover:opacity-100" />
              {!compact && (
                <span className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 translate-y-3 rounded-full bg-white px-4 py-2 text-xs font-semibold text-farm-green opacity-0 transition group-hover:translate-y-0 group-hover:opacity-100">
                  Explore Details
                </span>
              )}
              <div className={`absolute z-10 flex max-w-[calc(100%-2.75rem)] flex-col items-start gap-1 ${compact ? "top-2 left-2 lg:top-3 lg:left-3" : "top-3 left-3"}`}>
                {outOfStock ? (
                  <span className={`rounded-full bg-farm-green-dark/90 font-semibold text-white ${tagSizeClass("Out of Stock")}`}>
                    Out of Stock
                  </span>
                ) : (
                  <ProductBadge type={product.badge} />
                )}
              </div>
            </>
          )}
        </div>
      </Link>

      {!teaser && (
        <motion.button
          type="button"
          aria-label={fav ? "Remove from favorites" : "Add to favorites"}
          whileTap={motionAllowed ? { scale: 0.88 } : undefined}
          animate={fav ? { scale: [1, 1.15, 1] } : { scale: 1 }}
          className={`focus-ring absolute z-20 flex items-center justify-center rounded-full ${
            compact ? "top-2 right-2 size-11 lg:top-3 lg:right-3" : "top-3 right-3 size-11"
          } ${
            fav
              ? "bg-farm-accent text-white"
              : "bg-white/85 text-farm-green backdrop-blur-sm hover:bg-farm-accent hover:text-white"
          }`}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleFavorite(product);
          }}
        >
          <Heart className={`size-4 ${fav ? "fill-current" : ""}`} />
        </motion.button>
      )}

      <div className={`flex flex-1 flex-col ${compact ? "p-2.5 lg:p-4" : "p-3 sm:p-4"}`}>
        <Link href={`/product/${product.id}`} className="flex-1">
          {!teaser && (
            <p className={`text-eyebrow mb-1 text-[0.6rem] text-farm-green ${compact ? "hidden lg:block" : ""}`}>
              {product.categoryName || "Catalog"}
            </p>
          )}
          <h3
            className={`line-clamp-2 font-semibold text-farm-green-dark ${
              compact
                ? "text-sm leading-snug lg:font-heading lg:text-card-title"
                : "font-heading text-card-title"
            }`}
          >
            {product.name}
          </h3>
          {!teaser && product.tamilName && (
            <p className={`break-words text-farm-sage ${compact ? "text-[0.65rem] lg:mt-0.5 lg:text-xs" : "mt-0.5 text-xs"}`} lang="ta">
              {product.tamilName}
            </p>
          )}
          <p className="mt-2 text-sm font-semibold text-farm-green">
            {rules.paise ? (
              <>
                <span className="lg:font-heading lg:text-lg">{formatPrice(rules.paise / 100)}</span>{" "}
                <span className="lg:text-xs lg:font-normal lg:text-farm-sage">per {orderUnit(product, 1)}</span>
              </>
            ) : "Price unavailable"}
          </p>
          <p className="mt-1 text-xs leading-snug text-farm-sage">{minimumOrderText(product)}</p>
        </Link>

        {outOfStock ? (
          <div className={`flex items-center justify-center rounded-full bg-farm-sage/15 text-xs font-semibold text-farm-sage ${compact ? "mt-2 h-9" : "mt-3 h-11 text-sm"}`}>
            Out of Stock
          </div>
        ) : (
          <div className={compact ? "mt-2" : "mt-3"}>
            <button
              type="button"
              disabled={!hydrated}
              className="focus-ring min-h-11 w-full rounded-full bg-farm-green px-2 text-sm font-semibold text-farm-green-light disabled:opacity-50"
              onClick={() => {
                if (inCart) {
                  setOrderDrawerOpen(true);
                  return;
                }
                const error = addItem(product, rules.min, "listing", { merge: false });
                toast(error || "Added to cart");
              }}
            >
              {inCart ? "View cart" : "Add to cart"}
            </button>
          </div>
        )}
      </div>
    </motion.article>
  );
}
