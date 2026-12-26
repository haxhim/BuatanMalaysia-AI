import { invoiceTotals, posted } from "./SuiteFinanceMath.js";

// Domestic, individual MYR invoices. Keep the sandbox's unsigned v1.0 document
// separate from the accounting record and from any production signing workflow.
// https://sdk.myinvois.hasil.gov.my/documents/invoice-v1-0/
export const statesMY = ["Johor", "Kedah", "Kelantan", "Melaka", "Negeri Sembilan", "Pahang", "Pulau Pinang",
  "Perak", "Perlis", "Selangor", "Terengganu", "Sabah", "Sarawak", "Kuala Lumpur", "Labuan", "Putrajaya"]
  .map((name, index) => [String(index + 1).padStart(2, "0"), name]);

function validParty(p) {
  return p?.name?.trim() && /^[A-Z]{1,3}\d{1,13}$/.test(p.tin) && p.tin.length <= 14 &&
    ["BRN", "NRIC", "PASSPORT", "ARMY"].includes(p.idType) && p.registration?.trim() &&
    p.address?.trim() && p.city?.trim() && statesMY.some(([code]) => p.state === code) &&
    /^\+[1-9]\d{6,14}$/.test(p.phone) && (!p.postcode || /^\d{5}$/.test(p.postcode));
}

export function checkInvoice(d, supplier, buyer, codes) {
  const errors = [];
  if (!validParty(supplier) || !/^\d{5}$/.test(supplier.msic) || !supplier.activity?.trim())
    errors.push("Check supplier name, TIN, ID, Malaysian address, phone, MSIC and business activity.");
  if (!validParty(buyer)) errors.push("Check buyer name, TIN, ID, Malaysian address and phone.");
  const totals = invoiceTotals(d.items);
  if (!posted(d) || d.type !== "invoice" || !d.number?.trim() || d.number.length > 50 ||
      totals?.amountSen !== d.amountSen || totals?.taxSen !== d.taxSen ||
      !totals?.items.every(item => item.description?.trim() && item.description.length <= 300))
    errors.push("Select an issued invoice with valid line items, tax and totals.");
  if (d.items?.some((item, i) => !/^\d{3}$/.test(codes[i]) || Number(codes[i]) < 1 ||
      Number(codes[i]) > 45 || codes[i] === "004"))
    errors.push("Choose an individual invoice classification code for every line.");
  return errors;
}

const tag = (_, attributes) => [{ _, ...attributes }];
const amount = sen => tag(sen / 100, { currencyID: "MYR" });

function party(p, seller) {
  const ids = [["TIN", p.tin], [p.idType, p.registration], ["SST", p.sst || "NA"]];
  if (seller) ids.push(["TTX", p.ttx || "NA"]);
  return [{ Party: [{
    ...(seller && { IndustryClassificationCode: tag(p.msic, { name: p.activity }) }),
    PartyIdentification: ids.map(([schemeID, value]) => ({ ID: tag(value, { schemeID }) })),
    PostalAddress: [{
      CityName: tag(p.city), ...(p.postcode && { PostalZone: tag(p.postcode) }),
      CountrySubentityCode: tag(p.state), AddressLine: [{ Line: tag(p.address) }],
      Country: [{ IdentificationCode: tag("MYS", { listID: "ISO3166-1", listAgencyID: "6" }) }],
    }],
    PartyLegalEntity: [{ RegistrationName: tag(p.name) }],
    Contact: [{ Telephone: tag(p.phone) }],
  }] }];
}

function subtotal({ taxType, baseSen, taxSen, rate }) {
  return {
    TaxableAmount: amount(baseSen), TaxAmount: amount(taxSen),
    ...(rate !== undefined && { Percent: tag(Number(rate)) }),
    TaxCategory: [{ ID: tag(taxType), TaxScheme: [{ ID: tag("OTH", { schemeID: "UN/ECE 5153", schemeAgencyID: "6" }) }] }],
  };
}

export function myInvoisDocument(d, supplier, buyer, codes, issuedAt) {
  if (checkInvoice(d, supplier, buyer, codes).length) return null;
  const { items, amountSen, taxSen } = invoiceTotals(d.items);
  const byTaxType = new Map();
  for (const { taxType, baseSen, taxSen: tax } of items) {
    const group = byTaxType.get(taxType) || { taxType, baseSen: 0, taxSen: 0 };
    group.baseSen += baseSen;
    group.taxSen += tax;
    byTaxType.set(taxType, group);
  }
  return {
    _D: "urn:oasis:names:specification:ubl:schema:xsd:Invoice-2",
    _A: "urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2",
    _B: "urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2",
    Invoice: [{
      ID: tag(d.number), IssueDate: tag(issuedAt.slice(0,10)), IssueTime: tag(issuedAt.slice(11,19) + "Z"),
      InvoiceTypeCode: tag("01", { listVersionID: "1.0" }), DocumentCurrencyCode: tag("MYR"),
      AccountingSupplierParty: party(supplier, true), AccountingCustomerParty: party(buyer, false),
      TaxTotal: [{ TaxAmount: amount(taxSen), TaxSubtotal: Array.from(byTaxType.values(), subtotal) }],
      LegalMonetaryTotal: [{
        LineExtensionAmount: amount(amountSen - taxSen), TaxExclusiveAmount: amount(amountSen - taxSen),
        TaxInclusiveAmount: amount(amountSen), PayableAmount: amount(amountSen),
      }],
      InvoiceLine: items.map((item, i) => ({
        ID: tag(String(i + 1)), InvoicedQuantity: tag(item.quantity, { unitCode: "C62" }),
        LineExtensionAmount: amount(item.baseSen),
        TaxTotal: [{ TaxAmount: amount(item.taxSen), TaxSubtotal: [subtotal(item)] }],
        Item: [{ Description: tag(item.description), CommodityClassification: [
          { ItemClassificationCode: tag(codes[i], { listID: "CLASS" }) },
        ] }],
        Price: [{ PriceAmount: amount(item.unitSen) }],
        ItemPriceExtension: [{ Amount: amount(item.baseSen) }],
      })),
    }],
  };
}
