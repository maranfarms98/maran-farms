import assert from "node:assert/strict";
import test from "node:test";
import { buildOrderItems } from "../src/lib/orders/build-order-items.js";

const plant = {
  id: "super-napier",
  category_id: "napier",
  name: "Super Napier",
  price: "1.50",
  min_order: 500,
  track_inventory: true,
  stock_qty: 1000,
};
const animal = {
  ...plant, id: "farm-chick", category_id: "chicks", name: "Farm Chick", min_order: 1,
};
const item = { productId: plant.id, quantity: 500 };

function build(items) {
  const supabase = {
    from: () => ({
      select: () => ({ in: (_field, ids) => ({ data: [plant, animal].filter(({ id }) => ids.includes(id)) }) }),
    }),
  };
  return buildOrderItems(supabase, items, { online: true });
}

test("animal and mixed carts use the same online pricing", async () => {
  const animalItem = { productId: animal.id, quantity: 1 };
  assert.equal((await build([animalItem])).subtotalPaise, 150);
  const mixed = await build([item, animalItem]);
  assert.equal(mixed.subtotalPaise, 75150);
  assert.equal(mixed.orderItems.length, 2);
});

test("server rebuilds exact amounts and rejects invalid and excessive quantities", async () => {
  const result = await build([item]);
  assert.equal(result.total, 750);
  assert.equal(result.subtotalPaise, 75000);
  assert.equal(result.orderItems[0].lineTotal, 750);
  assert.equal((await build([])).status, 400);
  assert.equal((await build([{ ...item, quantity: 500.5 }])).status, 400);
  assert.equal((await build([{ ...item, quantity: 499 }])).status, 409);
  assert.equal((await build([item, item, item])).status, 409);
});
