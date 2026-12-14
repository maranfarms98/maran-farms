import { notFound } from "next/navigation";
import { getAllProducts, getProductById, getRelatedProducts } from "@/data/products";
import { getCategoryById } from "@/data/categories";
import { getProductGuide } from "@/data/product-guides";
import { ProductPageClient } from "@/components/product/product-page-client";
import { JsonLd } from "@/components/seo/json-ld";
import {
  breadcrumbJsonLd,
  productJsonLd,
} from "@/lib/schema";
import { pageMetadata, productMetaDescription, productPageTitle } from "@/lib/seo";

export async function generateStaticParams() {
  const products = await getAllProducts();
  return products.map((product) => ({ id: product.id }));
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  const product = await getProductById(id);
  if (!product) return { title: "Product" };
  const guide = getProductGuide(product.id);
  return pageMetadata({
    title: productPageTitle(product),
    description: productMetaDescription(product, guide),
    path: `/product/${product.id}`,
    image: product.image,
  });
}

export default async function ProductPage({ params }) {
  const { id } = await params;
  const product = await getProductById(id);
  if (!product) notFound();

  const [category, related] = await Promise.all([
    getCategoryById(product.categoryId),
    getRelatedProducts(product, 3),
  ]);

  const crumbs = [
    { name: "Home", href: "/" },
    ...(category ? [{ name: category.name, href: `/category/${category.slug}` }] : []),
    { name: product.name, href: `/product/${product.id}` },
  ];
  const guide = getProductGuide(product.id);

  return (
    <>
      <JsonLd data={productJsonLd(product)} />
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <ProductPageClient
        product={product}
        category={category}
        related={related}
        guide={guide}
        crumbs={crumbs}
      />
    </>
  );
}
