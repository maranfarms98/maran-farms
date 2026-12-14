import { formatPrice, pluralizeUnit } from "./format.js";
import { WHATSAPP_NUMBER } from "./site.js";

import { orderUnit, pricePaise } from "./catalog-order.js";
import { toWhatsAppE164 } from "./phone.js";

export function waUrl(text) {
  return `https://wa.me/${toWhatsAppE164(WHATSAPP_NUMBER)}?text=${encodeURIComponent(text)}`;
}

export function getGenericInquiryUrl() {
  const text =
    "Hello Maran Farms! I'd like to know more about your Napier plants, chicks, and small pets.";
  return waUrl(text);
}

export function getVisitInquiryUrl() {
  const text =
    "Hello Maran Farms! I'd like to visit the farm at Pallamaruthapatti, Karur. Please share a suitable time.";
  return waUrl(text);
}

export function getOrderInquiryUrl(orderId) {
  return waUrl(`Hello Maran Farms! I have a question about order ${orderId}.`);
}

export function buildOrderDraft(lines, pin = "") {
  let subtotalPaise = 0;
  const items = lines.map(({ product, quantity }) => {
    const paise = pricePaise(product.price);
    const amount = paise * quantity;
    subtotalPaise += amount;
    return `• ${product.name} — ${quantity} ${orderUnit(product, quantity)} × ${formatPrice(paise / 100)} = ${formatPrice(amount / 100)}`;
  });
  const location = /^\d{6}$/.test(pin) ? `Delivery PIN: ${pin}` : "Please ask me for my delivery PIN code.";
  return [
    "Hello Maran Farms! I'd like to check delivery and order:",
    items.join("\n"),
    `Items subtotal: ${formatPrice(subtotalPaise / 100)}`,
    `${location} Please confirm availability, delivery fee, ETA and final amount.`,
  ].join("\n\n");
}

/** Prefill a confirmation message for a phone order (admin sends manually). */
export function getPhoneOrderConfirmUrl(order) {
  const itemLines = (order.items || [])
    .map((item) => {
      const unit = pluralizeUnit(
        (item.unit || "unit").replace("per ", ""),
        item.quantity,
      );
      return `• ${item.name} — ${item.quantity} ${unit} × ${formatPrice(item.price)} = ${formatPrice(item.lineTotal ?? item.price * item.quantity)}`;
    })
    .join("\n");

  const statusNote =
    order.status === "paid"
      ? "Payment received. Thank you!"
      : "Payment pending — we will confirm when received.";

  const text = `Hello ${order.name}! Your Maran Farms order is confirmed.\n\nOrder: ${String(order.id).slice(0, 8)}\n\n${itemLines}\n\nTotal: ${formatPrice(Number(order.total))}\n\n${statusNote}`;
  return waUrl(text);
}
