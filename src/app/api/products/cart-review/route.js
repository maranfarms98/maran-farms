import { getCartProducts } from "@/data/products";

export async function POST(request) {
  const ids = await request.json().catch(() => null);
  if (!Array.isArray(ids) || !ids.length || ids.length > 50 ||
      ids.some((id) => typeof id !== "string" || !id || id.length > 200)) {
    return Response.json({ error: "Invalid product list." }, { status: 400 });
  }

  try {
    const products = await getCartProducts([...new Set(ids)]);
    return Response.json({ products }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Could not check the catalog." }, { status: 503 });
  }
}
