import { notFound } from "next/navigation";
import Link from "next/link";
import { getAllDistricts, getDistrictBySlug } from "@/data/districts";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbJsonLd } from "@/lib/schema";
import { pageMetadata } from "@/lib/seo";
import { getGenericInquiryUrl } from "@/lib/whatsapp";
import { TamilCaption } from "@/components/ui/tamil-caption";
import {
  FARM_ADDRESS_SHORT,
  GOOGLE_DIRECTIONS_URL,
} from "@/lib/site";

const CATEGORY_LINKS = [
  { href: "/category/napier-plants", label: "Napier & Plants" },
  { href: "/category/chicks-birds", label: "Chicks & Birds" },
  { href: "/category/small-pets", label: "Small Pets" },
];

export function generateStaticParams() {
  return getAllDistricts().map((d) => ({ district: d.slug }));
}

export async function generateMetadata({ params }) {
  const { district } = await params;
  const place = getDistrictBySlug(district);
  if (!place) return { title: "Delivery" };
  return pageMetadata({
    title: `Delivery enquiries for ${place.name} | Maran Farms`,
    description: `Contact Maran Farms to ask about availability, delivery charges and timing for ${place.name}.`,
    noindex: place.slug !== "karur",
    path: `/delivery/${place.slug}`,
  });
}

export default async function DistrictPage({ params }) {
  const { district } = await params;
  const place = getDistrictBySlug(district);
  if (!place) notFound();

  const crumbs = [
    { name: "Home", href: "/" },
    { name: `Delivery in ${place.name}`, href: `/delivery/${place.slug}` },
  ];

  return (
    <>
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <div className="container-farm max-w-3xl pt-[calc(6rem+env(safe-area-inset-top,0px))] pb-24 md:pt-28 md:pb-20">
        <Breadcrumbs items={crumbs} />
        <p className="text-eyebrow mt-8 text-farm-green">
          {place.slug === "karur" ? "Our farm · Karur" : "Delivery · Tamil Nadu"}
        </p>
        <h1 className="font-heading mt-2 text-[1.65rem] leading-tight text-farm-green-dark md:text-4xl">
          {place.slug === "karur" ? "Visit Maran Farms in Karur" : `Delivery enquiries for ${place.name}`}
        </h1>
        <TamilCaption className="mt-2">{place.tamilName}</TamilCaption>
        <p className="mt-5 leading-relaxed text-farm-sage">
          Share your PIN code on WhatsApp to confirm delivery, charges and availability.
          {place.slug === "karur" && " Message us before visiting the farm in Pallamaruthapatti."}
        </p>
        <a href={getGenericInquiryUrl()} target="_blank" rel="noopener noreferrer" className="focus-ring mt-4 inline-flex min-h-11 items-center rounded-full bg-farm-green px-5 font-semibold text-white">
          Check delivery on WhatsApp
        </a>

        {place.slug === "karur" ? (
          <div className="mt-10 overflow-hidden rounded-[2rem] border border-farm-green-dark/8 bg-farm-warm shadow-soft">
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5">
              <p className="min-w-0 text-sm text-farm-sage">{FARM_ADDRESS_SHORT}</p>
              <a
                href={GOOGLE_DIRECTIONS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="focus-ring shrink-0 text-sm font-semibold text-farm-green hover:text-farm-accent"
              >
                Get directions
              </a>
            </div>
          </div>
        ) : null}

        <section className="mt-12">
          <h2 className="font-heading text-2xl text-farm-green-dark">
            Order for {place.name}
          </h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-3">
            {CATEGORY_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="focus-ring flex h-full items-center justify-center rounded-2xl border border-farm-green-dark/10 bg-farm-warm px-4 py-5 text-center font-semibold text-farm-green-dark hover:border-farm-accent"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-12">
          <h2 className="font-heading text-2xl text-farm-green-dark">
            Other districts
          </h2>
          <ul className="mt-4 flex flex-wrap gap-3">
            {getAllDistricts()
              .filter((d) => d.slug !== place.slug)
              .map((d) => (
                <li key={d.slug}>
                  <Link
                    href={`/delivery/${d.slug}`}
                    className="focus-ring inline-flex rounded-full border border-farm-green-dark/10 bg-farm-cream px-4 py-2 text-sm font-medium text-farm-green hover:border-farm-accent"
                  >
                    {d.name}
                  </Link>
                </li>
              ))}
          </ul>
        </section>
      </div>
    </>
  );
}
