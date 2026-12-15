import { parseRM, rm } from "./model.js";
import { newProduct } from "./questions.js";

export const catalogError = "The product catalog cannot be read. Reload before editing.";
const priceError = "Enter RM 0.01 to RM 999,999.99 with up to two decimal places.";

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

export function marketingDraft(item) {
  const draft = newProduct();
  if (item) Object.assign(draft.answers, { name: item.name, price: rm(item.priceSen), offer: item.description });
  return draft;
}
