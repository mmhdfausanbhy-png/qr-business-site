import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeStoreSlug,
  visibleProducts,
  formatBaht,
  publicBusinessType
} from "../storefront-utils.mjs";

test("accepts valid lowercase public store slugs", () => {
  assert.equal(normalizeStoreSlug("rizkee-cafe-123"), "rizkee-cafe-123");
});

test("rejects malformed, mixed-case, and oversized store slugs", () => {
  assert.equal(normalizeStoreSlug("Rizkee-Cafe"), "");
  assert.equal(normalizeStoreSlug("../admin"), "");
  assert.equal(normalizeStoreSlug("a".repeat(49)), "");
  assert.equal(normalizeStoreSlug(""), "");
});

test("only returns available products and applies category filters", () => {
  const products = [
    { id: "1", category_id: "food", is_available: true },
    { id: "2", category_id: "drink", is_available: true },
    { id: "3", category_id: "food", is_available: false }
  ];
  assert.deepEqual(visibleProducts(products).map((item) => item.id), ["1", "2"]);
  assert.deepEqual(visibleProducts(products, "food").map((item) => item.id), ["1"]);
  assert.deepEqual(visibleProducts(null), []);
});

test("formats valid prices and rejects invalid amounts", () => {
  assert.equal(formatBaht(55), "55 บาท");
  assert.equal(formatBaht(12.5), "12.5 บาท");
  assert.equal(formatBaht(-1), "—");
  assert.equal(formatBaht("not-a-price"), "—");
});

test("maps known business types and safely falls back for unknown values", () => {
  assert.equal(publicBusinessType("restaurant"), "ร้านอาหาร");
  assert.equal(publicBusinessType("unknown"), "ธุรกิจ");
});
