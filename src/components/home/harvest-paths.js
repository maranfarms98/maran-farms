"use client";

import { CatalogImage } from "@/components/ui/catalog-image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { motion } from "framer-motion";
import { TamilCaption } from "@/components/ui/tamil-caption";
import { categoryImageAlt } from "@/lib/seo";
import { MotionReveal } from "@/components/motion/motion-reveal";
import { useMotionAllowed } from "@/components/motion/motion-provider";

function shortLine(description, fallback) {
  if (!description) return fallback;
  const first = description.split(".")[0]?.trim() || description.trim();
  if (first.length <= 72) return first.endsWith(".") ? first.slice(0, -1) : first;
  return `${first.slice(0, 69).trim()}…`;
}

function toPaths(categories) {
  if (!categories?.length) return [];
  return categories
    .slice(0, 3)
    .map((cat) => ({
      slug: cat.slug,
      name: cat.name,
      tamilName: cat.tamilName,
      image: cat.heroImage || cat.image || "/images/home-hero.jpg",
      line: shortLine(cat.description, "View products"),
    }));
}

function PathPanel({ path, isActive, showDivider, motionAllowed, onActivate }) {
  return (
    <Link
      href={`/category/${path.slug}`}
      onMouseEnter={onActivate}
      onFocus={onActivate}
      className="group relative h-full min-w-0 overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f0d2a8] focus-visible:ring-inset"
      style={{
        flexGrow: isActive ? 2.35 : 1,
        flexBasis: 0,
        transition: motionAllowed
          ? "flex-grow 0.7s cubic-bezier(0.22, 1, 0.36, 1)"
          : "none",
      }}
    >
      <motion.div
        className="absolute inset-0"
        animate={motionAllowed ? { scale: isActive ? 1.06 : 1.02 } : undefined}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
      >
        <CatalogImage
          src={path.image}
          alt={categoryImageAlt(path.name)}
          fill
          className="object-cover"
          sizes="(max-width:768px) 82vw, 50vw"
        />
      </motion.div>

      <div
        className={`absolute inset-0 transition-colors duration-500 ${
          isActive
            ? "bg-gradient-to-t from-farm-green-dark/90 via-farm-green-dark/35 to-transparent"
            : "bg-farm-green-dark/55"
        }`}
      />

      {showDivider && (
        <div className="absolute inset-y-0 left-0 w-px bg-white/15" aria-hidden />
      )}

      <div className="absolute inset-x-0 bottom-0 flex flex-col p-6 md:p-8">
        <span
          className={`font-heading text-[clamp(1.5rem,2.5vw,2.35rem)] font-semibold tracking-tight text-white transition-transform duration-500 ${
            isActive ? "translate-y-0" : "translate-y-1"
          }`}
        >
          {path.name}
        </span>
        <span className="mt-1 text-sm italic text-[#f0d2a8]" lang="ta">
          {path.tamilName}
        </span>
        <p
          className={`mt-3 max-w-xs text-sm leading-relaxed text-white/85 transition-all duration-500 ${
            isActive
              ? "max-h-24 opacity-100"
              : "max-h-0 overflow-hidden opacity-0"
          }`}
        >
          {path.line}
        </p>
        <span
          className={`mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#f0d2a8] transition-all duration-500 ${
            isActive ? "translate-x-0 opacity-100" : "-translate-x-2 opacity-0"
          }`}
        >
          Explore
          <ArrowUpRight className="size-4" />
        </span>
      </div>
    </Link>
  );
}

export function HarvestPaths({ categories = [] }) {
  const router = useRouter();
  const paths = toPaths(categories);
  const motionAllowed = useMotionAllowed();
  const [active, setActive] = useState(0);

  return (
    <section
      id="harvest-paths"
      className="relative scroll-mt-24 overflow-hidden bg-farm-green-dark"
      aria-labelledby="harvest-paths-heading"
    >
      <div className="container-farm pt-5 pb-3 md:pt-12 md:pb-8">
        <MotionReveal>
          <p className="text-eyebrow hidden text-[#f0d2a8] lg:block">Our Categories</p>
          <h2
            id="harvest-paths-heading"
            className="font-heading max-w-xl text-xl font-semibold text-white md:text-section lg:mt-3"
          >
            <span className="lg:hidden">Shop by category</span>
            <span className="hidden lg:inline">Browse what we grow</span>
          </h2>
          <TamilCaption tone="light" className="mt-2 hidden md:block">
            எங்கள் வகைகள்
          </TamilCaption>
        </MotionReveal>
      </div>

      {paths.length > 0 ? <>
        <div
          className="hidden h-[min(56vh,480px)] w-full md:flex"
          onMouseLeave={() => setActive(0)}
        >
          {paths.map((path, i) => (
            <PathPanel
              key={path.slug}
              path={path}
              isActive={active === i}
              showDivider={i > 0}
              motionAllowed={motionAllowed}
              onActivate={() => setActive(i)}
            />
          ))}
        </div>
        <div className="container-farm grid grid-cols-3 gap-2 pb-5 md:hidden">
          {paths.map((path) => (
            <Link
              key={path.slug}
              href={`/category/${path.slug}`}
              className="focus-ring relative flex min-w-0 min-h-24 items-end overflow-hidden rounded-xl"
            >
              <CatalogImage
                src={path.image}
                alt={categoryImageAlt(path.name)}
                fill
                className="object-cover"
                sizes="33vw"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-farm-green-dark/90 via-farm-green-dark/30 to-transparent" />
              <div className="relative w-full bg-farm-green-dark/70 p-2">
                <span className="block text-xs font-semibold text-white">{path.name}</span>
              </div>
            </Link>
          ))}
        </div>
      </> : <p className="container-farm pb-5 text-white">The catalog is temporarily unavailable. <button type="button" className="focus-ring min-h-11 underline" onClick={() => router.refresh()}>Retry catalog</button></p>}
    </section>
  );
}
