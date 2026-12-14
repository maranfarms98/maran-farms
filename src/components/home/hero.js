import Image from "next/image";
import { HeroVideo } from "@/components/home/hero-video";
import { TamilCaption } from "@/components/ui/tamil-caption";
import { ArrowDown, ArrowRight } from "lucide-react";

export function Hero() {
  return (
    <section className="relative isolate flex min-h-[24rem] items-end bg-farm-green-dark md:min-h-[34rem] lg:min-h-[var(--vvh,100dvh)] lg:overflow-hidden">
      <Image
        src="/images/home-hero.jpg"
        alt="Maran Farms fields in Pallamaruthapatti, Karur"
        fill
        preload
        sizes="100vw"
        className="-z-20 object-cover object-center"
      />
      <HeroVideo />
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-farm-green-dark via-farm-green-dark/65 to-farm-green-dark/35 lg:via-farm-green-dark/55 lg:to-transparent" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 hidden h-[min(40%,14rem)] bg-gradient-to-b from-farm-green-dark/80 via-farm-green-dark/35 to-transparent lg:block" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 hidden h-[55%] bg-gradient-to-t from-farm-green-dark/90 to-transparent lg:block" />
      <div className="container-farm py-10 pt-28 text-center md:py-16 lg:pb-28">
        <h1 className="font-heading text-4xl font-bold leading-tight text-white md:text-6xl lg:text-[6rem] lg:leading-[0.92] lg:drop-shadow-[0_4px_28px_rgba(0,0,0,0.55)]">
          <span className="lg:hidden">Shop </span>Maran Farms
        </h1>
        <p className="font-heading mx-auto mt-4 hidden max-w-xl text-[1.65rem] leading-tight font-medium text-[#f0d2a8] lg:block">
          Napier Plants, Farm-Fresh Chicks &amp; Small Pets
        </p>
        <p className="font-heading mt-4 hidden text-[1.35rem] font-medium italic text-white/90 lg:block">Rooted in integrity</p>
        <div aria-hidden className="mx-auto mt-5 hidden h-px w-16 bg-[#f0d2a8]/80 lg:block" />
        <p className="mx-auto mt-3 max-w-lg leading-relaxed text-white lg:mt-4 lg:text-[1.05rem]">
          Explore Napier grass, farm-raised chicks and small pets from our farm in Karur.
        </p>
        <TamilCaption tone="light" className="mt-2 hidden lg:block">
          தரமான நேப்பியர் · பண்ணை குஞ்சுகள் · செல்லப்பிராணிகள்
        </TamilCaption>
        <a
          href="#harvest-paths"
          className="focus-ring mt-5 inline-flex min-h-12 items-center gap-2 rounded-full bg-[#f0d2a8] px-6 font-semibold text-farm-green-dark lg:mt-8 lg:px-7"
        >
          Shop products <ArrowRight className="size-4" aria-hidden />
        </a>
      </div>
      <a href="#harvest-paths" aria-label="Scroll to products" className="focus-ring absolute bottom-5 left-1/2 hidden size-11 -translate-x-1/2 items-center justify-center text-white/75 lg:flex">
        <ArrowDown className="size-5" aria-hidden />
      </a>
    </section>
  );
}
