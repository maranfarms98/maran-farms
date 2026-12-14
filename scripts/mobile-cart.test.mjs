import assert from "node:assert/strict";
import test from "node:test";
import { minimumOrderText, orderRules, orderUnit, pricePaise, quantityError } from "../src/lib/catalog-order.js";
import { buildOrderDraft, waUrl } from "../src/lib/whatsapp.js";

const superNapier = {
  id: "super-napier",
  name: "Super Napier",
  price: 1.5,
  minOrder: 500,
  unit: "per stick",
  minOrderUnit: "sticks",
  trackInventory: true,
  stockQty: 1400,
};

test("uses the catalog minimum, exact prices and whole units", () => {
  const rules = orderRules(superNapier);
  assert.equal(rules.min, 500);
  assert.equal(orderUnit(superNapier, 1), "stick");
  assert.equal(rules.step, 1);
  assert.equal(minimumOrderText(superNapier), "Minimum 500 sticks · ₹750 before delivery");
  assert.equal(quantityError("501", rules), "");
  for (const input of ["", "500.5", "499", "1401", "-500"]) {
    assert.ok(quantityError(input, rules), input);
  }
  assert.ok(quantityError("501", { ...rules, step: 5 }));
  assert.equal(orderRules({ ...superNapier, stockQty: 499 }).available, false);
  assert.equal(pricePaise(null), null);
  assert.equal(minimumOrderText({ ...superNapier, price: null }), "Minimum 500 sticks");
});

test("encodes one WhatsApp draft with accurate subtotal and an optional PIN", () => {
  const line = { product: superNapier, quantity: 500 };
  const one = buildOrderDraft([line]);
  assert.match(one, /500 sticks × ₹1\.50 = ₹750/);
  assert.match(one, /Items subtotal: ₹750/);
  assert.match(one, /ask me for my delivery PIN/);
  const mixed = buildOrderDraft([line, {
    product: { name: "Farm Chick & partner", price: 40.25, minOrderUnit: "chick" },
    quantity: 2,
  }], "639002");
  const url = new URL(waUrl(mixed));
  assert.equal(url.hostname, "wa.me");
  assert.match(url.pathname, /^\/91\d{10}$/);
  assert.equal(url.searchParams.get("text"), mixed);
  assert.match(mixed, /Farm Chick & partner/);
  assert.match(mixed, /Items subtotal: ₹830\.50/);
  assert.match(mixed, /Delivery PIN: 639002/);
  assert.match(mixed, /availability, delivery fee, ETA and final amount/);
});
