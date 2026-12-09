const PRODUCT_ID_MAX_LENGTH = 64;

export function validateProduct(input) {
  const errors = {};
  const productId = String(input.productId ?? "").trim();
  const productName = String(input.productName ?? "").trim();
  const category = String(input.category ?? "").trim();
  const rawUnitPrice = input.unitPrice;
  const rawQuantity = input.quantity;
  const unitPrice = rawUnitPrice === "" || rawUnitPrice == null ? Number.NaN : Number(rawUnitPrice);
  const quantity = rawQuantity === "" || rawQuantity == null ? Number.NaN : Number(rawQuantity);

  if (!productId) {
    errors.productId = "Product ID is required.";
  } else if (productId.length > PRODUCT_ID_MAX_LENGTH) {
    errors.productId = `Product ID must be ${PRODUCT_ID_MAX_LENGTH} characters or fewer.`;
  }

  if (!productName) errors.productName = "Product name is required.";
  if (!category) errors.category = "Category is required.";
  if (!Number.isFinite(unitPrice) || unitPrice < 0) {
    errors.unitPrice = "Unit price must be a non-negative number.";
  }
  if (!Number.isInteger(quantity) || quantity < 0) {
    errors.quantity = "Quantity must be a non-negative whole number.";
  }

  if (Object.keys(errors).length > 0) return { errors };
  return {
    value: { productId, productName, category, unitPrice, quantity },
  };
}
