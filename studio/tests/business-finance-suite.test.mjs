import assert from "node:assert/strict";
import test from "node:test";
import {
  ageBucket, applyEntry, asCsv, invoiceTotals, journal, money, nextNumber, outstanding, parseStatement,
  purchaseTotals, readReceipt, receiptSuggestion, report,
} from "../client/modules/business/SuiteFinanceMath.js";
import { checkInvoice, myInvoisDocument } from "../client/modules/business/SuiteFinanceUBL.js";

const date = "2026-03-02", today = "2026-06-01";
const line = { description: "Service", price: "50.00", quantity: 2, rate: "6", taxType: "02" };
const invoice = { ...invoiceTotals([line]), status: "issued", type: "invoice", date, due: "2026-03-15",
  number: "INV-2026-0001", party: "Buyer", paidSen: 0, creditSen: 0, payments: [] };
const payment = { id: "p1", amountSen: 7000, date: "2026-04-01", kind: "payment", account: "Bank", reference: "P-1" };
const row = (kind,data) => ({ kind, id: kind + data.number, data });
const balance = (ledger, end) => report(ledger, date, end);

test("invoice line tax rounds per item, permits mixed rates and rejects unsafe amounts", () => {
  assert.equal(invoice.amountSen,10600);
  assert.equal(invoice.taxSen,600);
  const second = { ...line, price: "0.25", rate: "2.00", quantity: "1", taxType: "01" };
  const mixed = invoiceTotals([line, second, second, { ...second, rate: "", taxType: "06" }]);
  assert.equal(mixed.taxSen,602);
  assert.equal(mixed.amountSen,10677);
  for (const bad of [{ quantity: 0 }, { price: "0.999" }, { rate: 100.1 }, { quantity: "1.5" },
    { price: "99999999.99" }, { taxType: "arbitrary" }]) {
    assert.equal(invoiceTotals([{ ...line,...bad }]),null);
  }
  assert.equal(purchaseTotals("0","0"),null);
  assert.equal(purchaseTotals("10.00","10.01"),null);
  assert.deepEqual(purchaseTotals("1,234.56","12.34"),{ amountSen: 123456, taxSen: 1234 });
  assert.equal(money(-2234),"−RM 22.34");
});

test("payments and credit notes conserve sen, reject overpayment and keep a dated refund", () => {
  const first = applyEntry(invoice,payment,today);
  assert.equal(outstanding(first),3600);
  assert.equal(first.status,"partial");
  assert.equal(applyEntry(first,payment,today),null);
  assert.equal(applyEntry(first,{ ...payment, amountSen: 1, date },today),null);
  assert.equal(applyEntry(first,{ ...payment, amountSen: 1, date: "2026-07-01" },today),null);
  const refund = applyEntry(first,{ ...payment, id: "p2", kind: "credit", date: today, amountSen: 5300 },today);
  assert.equal(refund.payments[1].amountSen,-1700);
  assert.equal(refund.payments[1].taxSen,300);
  assert.equal(refund.paidSen,5300);
  assert.equal(outstanding(refund),0);
  assert.equal(refund.status,"paid");
  const ledger = journal([row("invoice",refund)]);
  assert.deepEqual(ledger.cash.map(p => p.amountSen),[7000,-1700]);
  const now = balance(ledger,today);
  assert.deepEqual([now.assets,now.sst,now.earnings,now.receivables],[5300,300,5000,0]);
  const prior = balance(ledger,"2026-03-31");
  assert.deepEqual([prior.cash,prior.receivables,prior.sst,prior.earnings],[0,10600,600,10000]);
  assert.equal(prior.ageing[0].bucket,"1–30 days");
  assert.equal(ageBucket("2026-03-01","2026-03-01"),"Current");
  assert.equal(ageBucket("2026-03-01","2026-05-31"),"Over 90 days");
});

test("posted documents balance across periods and drafts, quotes and bank rows never post", () => {
  const bill = { type: "bill", status: "issued", date, due: date, amountSen: 3050, taxSen: 50, category: "Meals", number: "B-1" };
  const paid = applyEntry(bill,{ ...payment, amountSen: 3000 },today);
  const rows = [row("invoice",invoice),row("receipt",paid),row("invoice",{ ...invoice,type: "quote" }),
    row("receipt",{ ...bill,status: "draft" }),row("bank",invoice),row("bank_match",paid)];
  const ledger = journal(rows);
  const r = balance(ledger,today);
  assert.deepEqual([r.revenue,r.expenses,r.net,r.receivables,r.payables,r.cash],[10000,3050,6950,10600,50,-3000]);
  assert.equal(r.assets,r.liabilities + r.earnings);
  assert.equal(r.taxes.length,2);
  assert.equal(r.ageing.length,2);
  const april = report(ledger,"2026-04-01","2026-04-30");
  assert.equal(april.net,0);
  assert.equal(april.cash,-3000);
  assert.equal(april.movement.length,1);
  assert.equal(april.earnings,6950);
  const legacy = journal(rows,{ sales: [{ id: "s1", date, amountSen: 4000, returnSen: 1000, status: "paid" }],
    expenses: [{ id: "e1", date, amountSen: 300 }] });
  const older = balance(legacy,today);
  assert.equal(older.net,9650);
  assert.equal(older.cash,-300);
});

test("voiding an unpaid invoice preserves earlier figures and reverses tax and ageing", () => {
  const ledger = journal([row("invoice",{ ...invoice,status: "void",voidDate: today })]);
  assert.equal(balance(ledger,"2026-05-31").assets,10600);
  const current = report(ledger,today,today);
  assert.equal(current.assets,0);
  assert.equal(current.sst,0);
  assert.equal(current.ageing.length,0);
  assert.equal(current.taxes[0].taxSen,-600);
  assert.equal(current.net,-10000);
  const converted = row("invoice",{ ...invoice, quote: { number: "QT-2026-0001" } });
  assert.equal(nextNumber("quote",[converted],date),"QT-2026-0002");
  assert.equal(nextNumber("invoice",[converted],date),"INV-2026-0002");
});

test("CSV and TSV statement import preserves signed values and refuses partial or malformed rows", () => {
  const statement = parseStatement('Date,Description,Amount\r\n2026-03-04,"One, two","1,000.50"\r\n05/03/2026,Fee,-0.25');
  assert.deepEqual(statement,[{ date: "2026-03-04", reference: "One, two", amountSen: 100050 },
    { date: "2026-03-05", reference: "Fee", amountSen: -25 }]);
  const text = "Tarikh\tRujukan\tDebit\tKredit\n01/03/2026\tBayaran\t\t50";
  assert.equal(parseStatement(text)[0].amountSen,5000);
  assert.equal(parseStatement(text + "\n31/02/2026\tFee\t3\t"),null);
  assert.equal(parseStatement(text + "\n06/03/2026\tFee\t3\t4"),null);
  assert.equal(parseStatement('Date,Description,Amount\n2026-03-04,"broken,5.00'),null);
  assert.equal(asCsv([["=X", "  +SUM(1)", -10, 'A"B']]), "\ufeff\"'=X\",\"'  +SUM(1)\",\"-10\",\"A\"\"B\"");
});

test("receipt parsing distinguishes total from subtotal and AI cannot set payment or posting status", () => {
  assert.deepEqual(readReceipt("Vendor\n10/02/2026\nSub total 80.00\nSST 4.80\nJumlah RM 84.80"),
    { party: "Vendor", date: "2026-02-10", amount: "84.80", tax: "4.80" });
  assert.deepEqual(receiptSuggestion('{"amount":84.80,"tax":4.8,"category":"Meals","status":"paid","date":"2026-02-31","account":"Injected"}'),
    { amount: "84.80", tax: "4.80", category: "Meals" });
  assert.equal(receiptSuggestion('{"currency":"SGD","amount":"5.00"}'),null);
  assert.equal(receiptSuggestion("unreadable"),null);
});

test("MyInvois preflight, MYR line-level tax detail, immutable invoice amount and UTC issue time", () => {
  const supplier = { name: "Seller", tin: "C12345678", idType: "BRN", registration: "202601000123",
    phone: "+60123456789", city: "City", address: "Office", state: "10", msic: "01111", activity: "Services" };
  const buyer = { ...supplier, name: "Buyer" };
  const issued = "2026-03-02T16:01:09.030Z";
  assert.deepEqual(checkInvoice(invoice,supplier,buyer,["022"]),[]);
  assert.equal(checkInvoice(invoice,supplier,{ ...buyer, state: "00" },["004"]).length,2);
  assert.equal(myInvoisDocument({ ...invoice, amountSen: 1 },supplier,buyer,["022"],issued),null);
  assert.equal(myInvoisDocument({ ...invoice, type: "quote" },supplier,buyer,["022"],issued),null);
  const doc = myInvoisDocument(invoice,supplier,buyer,["022"],issued).Invoice[0];
  assert.equal(doc.InvoiceTypeCode[0].listVersionID,"1.0");
  assert.equal(doc.IssueTime[0]._,"16:01:09Z");
  assert.equal(doc.LegalMonetaryTotal[0].PayableAmount[0]._,106);
  assert.equal(doc.TaxTotal[0].TaxAmount[0]._,6);
  assert.equal(doc.InvoiceLine[0].Price[0].PriceAmount[0]._,50);
  assert.equal(doc.InvoiceLine[0].TaxTotal[0].TaxSubtotal[0].TaxCategory[0].ID[0]._,"02");
  assert.equal(doc.AccountingSupplierParty[0].Party[0].PartyIdentification[2].ID[0]._,"NA");
});
