// Never forward the dashboard state or arbitrary custom fields to another tool.
export function businessProducts(value) {
  if (!Array.isArray(value) || value.length > 40) return [];
  const seen = new Set();
  const products = [];
  for (const item of value) {
    const { id, name, description = "", priceSen } = item || {};
    if (
      typeof id !== "string" ||
      !/^[\w-]{1,64}$/.test(id) ||
      seen.has(id) ||
      typeof name !== "string" ||
      !name.trim() ||
      name.length > 100 ||
      typeof description !== "string" ||
      description.length > 450 ||
      !Number.isSafeInteger(priceSen) ||
      priceSen < 1 ||
      priceSen > 99999999
    )
      continue;
    seen.add(id);
    products.push({
      id,
      name: name.trim(),
      description: description.trim(),
      priceSen,
    });
  }
  return products;
}
