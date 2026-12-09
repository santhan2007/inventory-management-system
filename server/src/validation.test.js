import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { validateProduct } from "./validation.js";

describe("validateProduct", () => {
  it("accepts valid product data and trims text fields", () => {
    assert.deepEqual(validateProduct({
      productId: "  SKU-1 ",
      productName: "  Widget ",
      category: "  Tools ",
      unitPrice: "12.5",
      quantity: "4",
    }), {
      value: {
        productId: "SKU-1",
        productName: "Widget",
        category: "Tools",
        unitPrice: 12.5,
        quantity: 4,
      },
    });
  });

  it("rejects invalid prices and non-whole or negative quantities", () => {
    const result = validateProduct({
      productId: "SKU-1",
      productName: "Widget",
      category: "Tools",
      unitPrice: -1,
      quantity: 1.5,
    });
    assert.ok(result.errors.unitPrice);
    assert.ok(result.errors.quantity);
  });

  it("rejects blank numeric fields rather than treating them as zero", () => {
    const result = validateProduct({
      productId: "SKU-1",
      productName: "Widget",
      category: "Tools",
      unitPrice: "",
      quantity: "",
    });
    assert.ok(result.errors.unitPrice);
    assert.ok(result.errors.quantity);
  });

  it("accepts zero values and rejects missing required fields", () => {
    assert.deepEqual(validateProduct({
      productId: "SKU-0",
      productName: "Free item",
      category: "Other",
      unitPrice: 0,
      quantity: 0,
    }).value.quantity, 0);

    const invalid = validateProduct({});
    assert.ok(invalid.errors.productId);
    assert.ok(invalid.errors.productName);
    assert.ok(invalid.errors.category);
  });
});
