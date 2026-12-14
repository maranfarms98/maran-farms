"use client";

import { CatalogImage } from "@/components/ui/catalog-image";
import Link from "next/link";
import { SlidersHorizontal } from "lucide-react";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { categoryImageAlt } from "@/lib/seo";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ProductCard } from "@/components/product/product-card";
import { TamilCaption } from "@/components/ui/tamil-caption";
import { CategoryFilters, SORT_OPTIONS } from "@/components/category/category-filters";
import { MobileFilterDrawer } from "@/components/category/mobile-filter-drawer";
import {
  useGsapAllowed,
  useMotionAllowed,
} from "@/components/motion/motion-provider";
import { useGsapContext } from "@/components/motion/use-gsap-context";
import { getGenericInquiryUrl } from "@/lib/whatsapp";
import { WhatsAppButton } from "@/components/ui/whatsapp-button";

function filterProducts(list, { search, sort, special }) {
  let result = [...list];
  const q = search.trim().toLowerCase();
  if (q) {
    result = result.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.tamilName || "").toLowerCase().includes(q) ||
        (p.description || "").toLowerCase().includes(q),
    );
  }
  if (special !== "all") {
    result = result.filter((p) => p.badge === special);
  }
  if (sort === "price-asc") result.sort((a, b) => a.price - b.price);
  if (sort === "price-desc") result.sort((a, b) => b.price - a.price);
  if (sort === "az") result.sort((a, b) => a.name.localeCompare(b.name));
  return result;
}

export function CategoryPageClient({ category, products, allCategories, crumbs }) {
  const all = products;
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("relevance");
  const [special, setSpecial] = useState("all");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const categoryRowRef = useRef(null);
  const motionAllowed = useMotionAllowed();
  const gsapAllowed = useGsapAllowed();
  const heroRef = useGsapContext(
    ({ gsap, el }) => {
      const img = el.querySelector("[data-cat-hero]");
      if (!img) return;
      gsap.to(img, {
        yPercent: 10,
        ease: "none",
        scrollTrigger: {
          trigger: el,
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      });
    },
    [gsapAllowed],
  );

  const filtered = useMemo(
    () => filterProducts(all, { search, sort, special }),
    [all, search, sort, special],
  );

  const reset = () => {
    setSearch("");
    setSort("relevance");
    setSpecial("all");
  };

  useLayoutEffect(() => {
    const row = categoryRowRef.current;
    if (!row) return;

    const align = () => {
      const active = row.querySelector("[data-active-category='true']");
      if (!active) return;
      row.style.paddingRight = "";
      const padLeft = parseFloat(getComputedStyle(row).paddingLeft) || 0;
      const padRight = parseFloat(getComputedStyle(row).paddingRight) || 0;
      const last = row.lastElementChild;
      const contentEnd = last
        ? last.offsetLeft + last.offsetWidth + padRight
        : 0;
      const fills = contentEnd >= row.clientWidth - 8;
      if (!fills) {
        row.scrollLeft = 0;
        return;
      }
      const room = row.clientWidth - active.offsetWidth - padLeft;
      if (room > 0) row.style.paddingRight = `${room}px`;
      row.scrollLeft = Math.max(0, active.offsetLeft - padLeft);
    };

    align();
    window.addEventListener("resize", align);
    return () => window.removeEventListener("resize", align);
  }, [category.slug]);

  return (
    <>
      <section
        ref={heroRef}
        className="relative min-h-72 overflow-hidden bg-farm-green-dark md:h-[32rem]"
      >
        <div data-cat-hero className="absolute inset-0 will-change-transform">
          <CatalogImage
            src={category.heroImage || category.image || "/images/home-hero.jpg"}
            alt={categoryImageAlt(category.name)}
            fill
            preload
            className="object-cover"
            sizes="100vw"
          />
        </div>
        <div
          className={`absolute inset-0 bg-gradient-to-t ${category.gradient || "from-farm-green-dark via-farm-green-dark/65 to-farm-green-dark/30"} pointer-events-none`}
        />
        <div className="grain-overlay pointer-events-none absolute inset-0" />
        <div className="relative z-10 container-farm flex h-full flex-col justify-end pb-10 pt-28 md:pb-14">
          {crumbs?.length ? (
            <div className="mb-6">
              <Breadcrumbs items={crumbs} tone="light" />
            </div>
          ) : null}
          <p className="text-eyebrow text-[#f0d2a8]">Category</p>
          <h1 className="font-heading text-section mt-2 text-white">
            {category.name}
          </h1>
          <TamilCaption tone="light" className="mt-2">
            {category.tamilName}
          </TamilCaption>
          <p className="mt-3 line-clamp-3 max-w-xl text-farm-green-light/85">
            {category.description}
          </p>
        </div>
      </section>

      <div className="border-b border-farm-green-dark/8 bg-white lg:border-b-0">
        <div className="container-farm py-4 lg:py-6">
          <p className="mb-3 text-eyebrow text-farm-sage">Other categories</p>
          <div
            ref={categoryRowRef}
            className="hide-scrollbar relative -mx-[1.125rem] flex gap-4 overflow-x-auto px-[1.125rem] py-1 md:-mx-8 md:px-8 lg:snap-x lg:snap-mandatory lg:gap-3 lg:py-2"
          >
            {allCategories.map((cat) => {
              const active = cat.slug === category.slug;
              return (
                <Link
                  key={cat.id}
                  href={`/category/${cat.slug}`}
                  data-active-category={active ? "true" : "false"}
                  className={`focus-ring group relative flex w-[5.25rem] shrink-0 flex-col items-center gap-2 text-center md:w-24 lg:h-16 lg:w-[200px] lg:snap-start lg:items-start lg:justify-end lg:overflow-hidden lg:rounded-2xl lg:border lg:border-white/80 lg:text-left ${active ? "lg:ring-2 lg:ring-farm-accent lg:ring-offset-2" : ""}`}
                >
                  <span
                    className={`relative block size-[4.5rem] overflow-hidden rounded-full bg-farm-warm md:size-20 lg:absolute lg:inset-0 lg:size-full lg:rounded-none lg:ring-0 lg:ring-offset-0 ${
                      active
                        ? "ring-2 ring-farm-green ring-offset-2 ring-offset-white"
                        : "ring-1 ring-farm-green-dark/10"
                    }`}
                  >
                    <CatalogImage
                      src={cat.image || cat.heroImage}
                      alt=""
                      fill
                      className="object-cover transition duration-500 group-hover:scale-105"
                      sizes="(min-width: 1024px) 200px, 80px"
                    />
                  </span>
                  <span aria-hidden className="pointer-events-none absolute inset-0 hidden bg-gradient-to-t from-farm-green-dark/85 via-farm-green-dark/30 to-transparent lg:block" />
                  <span
                    className={`line-clamp-2 text-xs leading-snug lg:relative lg:p-3 lg:text-sm lg:font-semibold lg:text-white ${
                      active ? "font-semibold text-farm-green" : "font-medium text-farm-green-dark"
                    }`}
                  >
                    {cat.name}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      <div className="container-farm pt-5 pb-24 lg:pt-0">
        <div className="mb-5 flex items-center justify-between gap-3 lg:hidden">
          <p className="text-sm text-farm-sage">
            <span className="font-semibold text-farm-green-dark">{filtered.length}</span>
            {" "}of {all.length} products
          </p>
          <div className="flex items-center gap-2">
            <label className="sr-only" htmlFor="cat-sort-bar">
              Sort products
            </label>
            <select
              id="cat-sort-bar"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="focus-ring h-10 max-w-[11rem] rounded-full border border-farm-green-dark/10 bg-white px-3 text-sm text-farm-green-dark"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="focus-ring inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-farm-green-dark/10 bg-white text-farm-green lg:hidden"
              aria-label="Filters"
            >
              <SlidersHorizontal className="size-4" />
            </button>
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          <CategoryFilters
            className="hidden lg:col-span-3 lg:sticky lg:top-24 lg:block lg:self-start"
            search={search}
            setSearch={setSearch}
            sort={sort}
            setSort={setSort}
            special={special}
            setSpecial={setSpecial}
          />

          <div className="lg:col-span-9">
            <p className="mb-6 hidden text-sm text-farm-sage lg:block">
              Showing {filtered.length} of {all.length} products
            </p>
            {filtered.length === 0 ? (
              <div className="rounded-3xl bg-farm-warm px-6 py-16 text-center">
                <h3 className="font-heading text-2xl text-farm-green-dark">
                  No products found
                </h3>
                <TamilCaption className="mt-2">
                  பொருட்கள் கிடைக்கவில்லை
                </TamilCaption>
                <p className="mx-auto mt-3 max-w-md text-farm-sage">
                  Try adjusting your search or filters, or message us on WhatsApp.
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={reset}
                    className="focus-ring inline-flex h-11 items-center rounded-full bg-farm-accent px-6 text-sm font-semibold text-white"
                  >
                    Reset Filters
                  </button>
                  <WhatsAppButton href={getGenericInquiryUrl()} />
                </div>
              </div>
            ) : (
              <motion.div
                layout
                className="grid grid-cols-2 items-stretch gap-3 sm:gap-4 lg:grid-cols-3 lg:gap-5"
              >
                <AnimatePresence mode="popLayout">
                  {filtered.map((p) => (
                    <motion.div
                      key={p.id}
                      layout
                      className="h-full"
                      initial={motionAllowed ? { opacity: 0, y: 8 } : false}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.25 }}
                    >
                      <ProductCard product={p} compact />
                    </motion.div>
                  ))}
                </AnimatePresence>
              </motion.div>
            )}
          </div>
        </div>
      </div>

      <MobileFilterDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        search={search}
        setSearch={setSearch}
        sort={sort}
        setSort={setSort}
        special={special}
        setSpecial={setSpecial}
        resultCount={filtered.length}
      />
    </>
  );
}
