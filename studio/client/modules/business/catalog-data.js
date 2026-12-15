import { MAX_BYTES, parseRM, readBooks, rm } from "./model.js";
import { newProduct } from "./questions.js";

export const maxProducts = 40;
export const catalogError = "The product catalog cannot be read. Reload before editing.";
const priceError = "Enter RM 0.01 to RM 999,999.99 with up to two decimal places.";

function validItem(item) {
  return item && typeof item === "object" && !Array.isArray(item) && Object.keys(item).length === 4
    && typeof item.id === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(item.id)
    && typeof item.name === "string" && item.name.trim() && item.name.length <= 100
    && Number.isInteger(item.priceSen) && item.priceSen >= 1 && item.priceSen <= 99999999
    && typeof item.description === "string" && item.description.length <= 450;
}

export function readCatalog(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const items = value.catalog === undefined ? [] : value.catalog;
  if (!Array.isArray(items) || items.length > maxProducts || !items.every(validItem)) return null;
  return new Set(items.map((entry) => entry.id)).size === items.length ? items : null;
}

export function productInput({ name, price, description }, id) {
  const priceSen = parseRM(price);
  if (!name.trim() || name.length > 100) return { error: "Enter a product name of up to 100 characters." };
  if (!priceSen || priceSen > 99999999) return { error: priceError };
  if (description.length > 450) return { error: "Keep the description within 450 characters." };
  return { item: { id, name: name.trim(), priceSen, description: description.trim() } };
}

export function productKey(item) {
  return item ? JSON.stringify([item.id, item.name, item.priceSen, item.description]) : "";
}

// Only change the catalog. The host also checks the integration revision at save time.
export function catalogChange(value, previous, item) {
  const items = readCatalog(value);
  if (!items || (item && !validItem(item)) || (!previous && !item)) return { error: catalogError };
  if (readBooks(value).damaged) return { error: "Some records are invalid. Editing is paused to protect your data." };
  const index = items.findIndex((row) => row.id === (previous || item).id);
  if (previous ? (productKey(previous) !== productKey(items[index]) || (item && item.id !== previous.id)) : index !== -1)
    return { error: "This product changed. Reopen the catalog before saving." };
  const catalog = items.slice();
  if (!item) catalog.splice(index, 1);
  else if (!previous) {
    if (items.length >= maxProducts) return { error: "The catalog holds up to 40 products." };
    catalog.push(item);
  } else catalog[index] = item;

  const next = { ...value, catalog };
  if (new TextEncoder().encode(JSON.stringify(next)).length > MAX_BYTES)
    return { error: "This change would exceed 95 KiB. Shorten the description or free up space first." };
  return { next, selectedId: item?.id ?? catalog[index]?.id ?? catalog.at(-1)?.id ?? "" };
}

export function marketingDraft(item) {
  const draft = newProduct();
  if (item) Object.assign(draft.answers, { name: item.name, price: rm(item.priceSen), offer: item.description });
  return draft;
}
