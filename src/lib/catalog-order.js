import { formatPrice, pluralizeUnit } from "./format.js";

export function pricePaise(price) {
  if (typeof price !== "number" || !Number.isFinite(price) || price <= 0) return null;
  const paise = Math.round(price * 100);
  return Number.isSafeInteger(paise) && paise > 0 ? paise : null;
}

export function orderRules(product) {
  const min = Number.isSafeInteger(product.minOrder) && product.minOrder > 0 ? product.minOrder : 1;
  const paise = pricePaise(product.price);
  const max = Math.min(
    2147483647, // Quantities use PostgreSQL integer stock fields.
    paise ? Math.floor(Number.MAX_SAFE_INTEGER / paise) : 0,
    product.trackInventory ? (product.stockQty ?? 0) : Infinity,
  );
  // The catalog stores a minimum and stock, with no pack-multiple field.
  return { min, max, step: 1, paise, available: product.inStock !== false && max >= min };
}

const singularUnits = {
  sticks: "stick", plants: "plant", chicks: "chick", birds: "bird",
  rabbits: "rabbit", hamsters: "hamster", pairs: "pair", packs: "pack", units: "unit", each: "unit",
};

export function orderUnit(product, quantity) {
  const priceUnit = product.unit?.replace(/^per /, "");
  const unit = (product.minOrderUnit || priceUnit || "unit").replace(/^per /, "");
  const singular = singularUnits[unit] || (priceUnit && priceUnit !== "each" && pluralizeUnit(priceUnit, 2) === unit ? priceUnit : unit);
  return pluralizeUnit(singular, quantity);
}

export function quantityError(raw, rules) {
  if (!rules.available) return rules.paise ? "Unavailable for this minimum order." : "Price unavailable.";
  if (raw === "") return "Enter a quantity.";
  const quantity = Number(raw);
  if (!/^\d+$/.test(String(raw)) || !Number.isSafeInteger(quantity)) return "Enter a whole number.";
  if (quantity < rules.min) return `Minimum quantity is ${rules.min.toLocaleString("en-IN")}.`;
  if (quantity > rules.max) return `Maximum quantity is ${rules.max.toLocaleString("en-IN")}.`;
  if ((quantity - rules.min) % rules.step !== 0) return `Use increments of ${rules.step}.`;
  return "";
}

export function minimumOrderText(product) {
  const { min, paise } = orderRules(product);
  const amount = paise && Number.isSafeInteger(paise * min) ? ` · ${formatPrice(paise * min / 100)} before delivery` : "";
  return `Minimum ${min} ${orderUnit(product, min)}${amount}`;
}
