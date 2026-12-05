export function billingKind(files, template) {
  if (template === "sales" || files["data/editions.json"]) return "sale";
  if (
    ["membership", "system"].includes(template) ||
    files["data/plans.json"] ||
    files["data/resources.json"]
  )
    return "plan";
  return null;
}
