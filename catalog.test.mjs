import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { priceFor } from "./price.mjs";
const read = (file) => JSON.parse(readFileSync(file));
const catalog = read("catalog.json"),
  views = read("views.json"),
  other = read("silver-photos.json");
test("Every product has a distinct slug, local photos and a positive price", () => {
  assert.equal(new Set(catalog.map((p) => p.slug)).size, catalog.length);
  for (const p of catalog) {
    assert.ok(p.price > 0);
    if (p.photoSets) continue;
    const urls =
      other[p.slug] ||
      Array.from(
        { length: views[p.slug] },
        (_, i) => "/products/" + p.slug + "-" + i + ".webp",
      );
    assert.ok(urls.length);
    for (const url of urls) assert.ok(statSync("public" + url).size > 0);
  }
});
test("Kundan model prices and admin adjustments", () => {
  const p = catalog.find(
    (p) =>
      p.slug === "gs-elegant-kundan-pearl-drop-earrings-premium-german-silver",
  );
  assert.equal(priceFor(p, "Model 1"), 150);
  assert.equal(priceFor(p, "Model 2"), 240);
  assert.equal(priceFor({ ...p, price: 160 }, "Model 2"), 250);
});
test("Earring finishes have matching gallery records and INR prices", () => {
  const files = read("earrings.json");
  const pieces = catalog.filter((p) => p.photoSets);
  assert.equal(pieces.length, 800);
  let n = 0;
  for (const p of pieces) {
    const options = p.options.length ? p.options : [""];
    assert.deepEqual(Object.keys(files[p.slug]), options);
    options.forEach((value, j) => {
      const urls = files[p.slug][value];
      assert.ok(urls.length >= 2);
      assert.equal(priceFor(p, value), p.optionPrices?.[value] ?? p.price);
      assert.deepEqual(
        urls.map((url) => url.split("?")[0].split(".").pop()),
        p.photoSets[j],
      );
      n += urls.length;
    });
  }
  assert.equal(n, 5121);
  const sample = pieces.find(
    (p) => p.name === "Adaa Silver Curved Pearl Drops",
  );
  assert.equal(priceFor(sample, "White Rhodium"), 1049);
  assert.equal(priceFor(sample, "Mehandi"), 1139);
});
