// The 8 given tests. Do not change them. Add your own at the bottom.
function shop() { const k = createKhata(); accepted(k.addCustomer({ name: "Ahmed", phone: "0300-1", limit: 5000 }), "Add customer"); return k; }

test("T1 (R3) Udhaar of 1,500 makes the balance 1,500", () => {
  const k = shop(); accepted(k.addUdhaar("0300-1", 1500, "2026-12-01")); equal(k.getBalance("0300-1"), 1500, "Balance");
});
test("T2 (R3) Payment of 500 makes the balance 1,000", () => {
  const k = shop(); k.addUdhaar("0300-1", 1500, "2026-12-01"); accepted(k.addPayment("0300-1", 500, "2026-12-02")); equal(k.getBalance("0300-1"), 1000, "Balance");
});
test("T3 (R1) The same phone number twice is refused", () => {
  const k = shop(); refused(k.addCustomer({ name: "Sara", phone: "0300-1", limit: 3000 }), "Second customer");
});
test("T4 (R2) Amounts of 0 and -100 are refused", () => {
  const k = shop(); refused(k.addUdhaar("0300-1", 0, "2026-12-01"), "Amount 0"); refused(k.addUdhaar("0300-1", -100, "2026-12-01"), "Amount -100"); equal(k.getBalance("0300-1"), 0, "Balance");
});
test("T5 (R4) Udhaar exactly up to the limit is accepted", () => {
  const k = shop(); k.addUdhaar("0300-1", 4000, "2026-12-01"); accepted(k.addUdhaar("0300-1", 1000, "2026-12-02")); equal(k.getBalance("0300-1"), 5000, "Balance");
});
test("T6 (R4, R6) Rs 1 above the limit is refused and the balance stays the same", () => {
  const k = shop(); k.addUdhaar("0300-1", 5000, "2026-12-01"); refused(k.addUdhaar("0300-1", 1, "2026-12-02")); equal(k.getBalance("0300-1"), 5000, "Balance");
});
test("T7 (R5) A payment bigger than the balance is refused", () => {
  const k = shop(); k.addUdhaar("0300-1", 1000, "2026-12-01"); refused(k.addPayment("0300-1", 1001, "2026-12-02")); equal(k.getBalance("0300-1"), 1000, "Balance");
});
test("T8 (R3) Two customers have separate balances", () => {
  const k = shop(); accepted(k.addCustomer({ name: "Sara", phone: "0300-2", limit: 3000 })); k.addUdhaar("0300-1", 700, "2026-12-01"); k.addUdhaar("0300-2", 200, "2026-12-01");
  equal(k.getBalance("0300-1"), 700, "Ahmed"); equal(k.getBalance("0300-2"), 200, "Sara");
});

// MY TESTS (write these after the client change)
// test("T9 (R8) ...", () => { ... });

// Task 1 (R1, R6): adding a customer
function refusedWithCode(r, code, what) { refused(r, what); equal(r.code, code, (what || "Action") + " code"); }

test("T9 (R1) An empty name or a name with only spaces is refused", () => {
  const k = createKhata();
  refusedWithCode(k.addCustomer({ name: "", phone: "0300-1", limit: 5000 }), "NAME_REQUIRED", "Empty name");
  refusedWithCode(k.addCustomer({ name: "   ", phone: "0300-1", limit: 5000 }), "NAME_REQUIRED", "Spaces only");
});
test("T10 (R1) A phone not like 03XX-digits is refused", () => {
  const k = createKhata();
  refusedWithCode(k.addCustomer({ name: "Ahmed", phone: "0300", limit: 5000 }), "PHONE_FORMAT", "Phone 0300");
  refusedWithCode(k.addCustomer({ name: "Ahmed", phone: "1234-5", limit: 5000 }), "PHONE_FORMAT", "Phone 1234-5");
  accepted(k.addCustomer({ name: "Ahmed", phone: "0321-1234567", limit: 5000 }), "Phone 0321-1234567");
});
test("T11 (R1, R2) A limit of 0 or -5 is refused", () => {
  const k = createKhata();
  refusedWithCode(k.addCustomer({ name: "Ahmed", phone: "0300-1", limit: 0 }), "NOT_POSITIVE", "Limit 0");
  refusedWithCode(k.addCustomer({ name: "Ahmed", phone: "0300-1", limit: -5 }), "NOT_POSITIVE", "Limit -5");
});
test("T12 (R1, R2) A decimal limit is refused with 'Whole rupees only'", () => {
  const r = createKhata().addCustomer({ name: "Ahmed", phone: "0300-1", limit: 100.5 });
  refusedWithCode(r, "NOT_WHOLE", "Limit 100.5"); equal(r.error, "Whole rupees only", "Message");
});
test("T13 (R1, R2) A limit given as text or left empty is refused", () => {
  const k = createKhata();
  refusedWithCode(k.addCustomer({ name: "Ahmed", phone: "0300-1", limit: "1500" }), "NOT_A_NUMBER", "Limit \"1500\"");
  refusedWithCode(k.addCustomer({ name: "Ahmed", phone: "0300-1" }), "NOT_A_NUMBER", "No limit");
});
test("T14 (R1, R6) The same phone twice gives the PHONE_TAKEN code", () => {
  const k = shop();
  refusedWithCode(k.addCustomer({ name: "Sara", phone: "0300-1", limit: 3000 }), "PHONE_TAKEN", "Second customer");
});
test("T15 (R1) Two customers may have the same name with different phones", () => {
  const k = shop();
  accepted(k.addCustomer({ name: "Ahmed", phone: "0300-2", limit: 3000 }), "Second Ahmed");
});
test("T16 (R6) A refused customer is not saved, so the phone can be used after", () => {
  const k = createKhata();
  refused(k.addCustomer({ name: "Ahmed", phone: "0300-1", limit: 0 }), "Limit 0");
  accepted(k.addCustomer({ name: "Ahmed", phone: "0300-1", limit: 5000 }), "Fixed entry");
});
test("T17 Amounts are shown like Rs 1,500", () => {
  equal(formatRupees(1500), "Rs 1,500", "1500"); equal(formatRupees(0), "Rs 0", "0"); equal(formatRupees(1234567), "Rs 1,234,567", "1234567");
});

// Task 2 (R2, R3, R4, R6): udhaar and balance
function localDate(daysFromToday) {
  const d = new Date(); d.setDate(d.getDate() + daysFromToday);
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}

test("T18 (R2, R6) A decimal udhaar is refused with 'Whole rupees only'", () => {
  const k = shop(); const r = k.addUdhaar("0300-1", 100.5, "2026-12-01");
  refusedWithCode(r, "NOT_WHOLE", "Amount 100.5"); equal(r.error, "Whole rupees only", "Message"); equal(k.getBalance("0300-1"), 0, "Balance");
});
test("T19 (R2, R6) An udhaar given as text or left empty is refused", () => {
  const k = shop();
  refusedWithCode(k.addUdhaar("0300-1", "1500", "2026-12-01"), "NOT_A_NUMBER", "Amount \"1500\"");
  refusedWithCode(k.addUdhaar("0300-1", undefined, "2026-12-01"), "NOT_A_NUMBER", "No amount");
  equal(k.getBalance("0300-1"), 0, "Balance");
});
test("T20 (R2, R6) A missing or badly written date is refused", () => {
  const k = shop();
  refusedWithCode(k.addUdhaar("0300-1", 100), "DATE_INVALID", "No date");
  refusedWithCode(k.addUdhaar("0300-1", 100, "09-12-2026"), "DATE_INVALID", "Date 09-12-2026");
  refusedWithCode(k.addUdhaar("0300-1", 100, "2026-13-01"), "DATE_INVALID", "Month 13");
  refusedWithCode(k.addUdhaar("0300-1", 100, "2026-02-30"), "DATE_INVALID", "30 February");
  equal(k.getBalance("0300-1"), 0, "Balance");
});
test("T21 (R2, R6) A future date is refused; today and old dates are allowed", () => {
  const k = shop();
  refusedWithCode(k.addUdhaar("0300-1", 100, localDate(1)), "DATE_FUTURE", "Tomorrow");
  equal(k.getBalance("0300-1"), 0, "Balance after refusal");
  accepted(k.addUdhaar("0300-1", 100, localDate(0)), "Today");
  accepted(k.addUdhaar("0300-1", 100, "2020-01-15"), "Old date");
  equal(k.getBalance("0300-1"), 200, "Balance");
});
test("T22 (R6) Udhaar for a phone that does not exist gives 'Customer not found'", () => {
  const r = shop().addUdhaar("0300-9", 100, "2026-12-01");
  refusedWithCode(r, "NOT_FOUND", "Unknown phone"); equal(r.error, "Customer not found", "Message");
});
test("T23 (R3) getBalance of a phone that does not exist is 0", () => {
  equal(shop().getBalance("0300-9"), 0, "Balance");
});
test("T24 (R4, R6) Over-limit udhaar gives OVER_LIMIT and says how much more is allowed", () => {
  const k = shop(); k.addUdhaar("0300-1", 3500, "2026-12-01");
  const r = k.addUdhaar("0300-1", 2000, "2026-12-02");
  refusedWithCode(r, "OVER_LIMIT", "Over limit"); equal(r.error, "Udhaar is over the limit. Up to Rs 1,500 more is allowed", "Message");
  equal(k.getBalance("0300-1"), 3500, "Balance");
});
test("T25 (R2) The note is optional", () => {
  const k = shop();
  accepted(k.addUdhaar("0300-1", 100, "2026-12-01", "sugar and tea"), "With note");
  accepted(k.addUdhaar("0300-1", 100, "2026-12-01"), "Without note");
  equal(k.getBalance("0300-1"), 200, "Balance");
});

// Task 3 (R2, R3, R5, R6): payments
test("T26 (R5, R6) Any payment when the balance is 0 is refused", () => {
  const k = shop(); const r = k.addPayment("0300-1", 1, "2026-12-01");
  refusedWithCode(r, "OVER_BALANCE", "Payment at balance 0"); equal(r.error, "Payment is more than the balance (Rs 0)", "Message");
  equal(k.getBalance("0300-1"), 0, "Balance");
});
test("T27 (R3, R5) A payment exactly equal to the balance is accepted and makes it 0", () => {
  const k = shop(); k.addUdhaar("0300-1", 1500, "2026-12-01");
  accepted(k.addPayment("0300-1", 1500, "2026-12-02")); equal(k.getBalance("0300-1"), 0, "Balance");
});
test("T28 (R5, R6) Over-balance payment gives OVER_BALANCE and shows the balance", () => {
  const k = shop(); k.addUdhaar("0300-1", 1500, "2026-12-01");
  const r = k.addPayment("0300-1", 2000, "2026-12-02");
  refusedWithCode(r, "OVER_BALANCE", "Over balance"); equal(r.error, "Payment is more than the balance (Rs 1,500)", "Message");
  equal(k.getBalance("0300-1"), 1500, "Balance");
});
test("T29 (R2, R6) Payment amounts: 0, negative, decimal, text and empty are refused", () => {
  const k = shop(); k.addUdhaar("0300-1", 1000, "2026-12-01");
  refusedWithCode(k.addPayment("0300-1", 0, "2026-12-02"), "NOT_POSITIVE", "Amount 0");
  refusedWithCode(k.addPayment("0300-1", -100, "2026-12-02"), "NOT_POSITIVE", "Amount -100");
  refusedWithCode(k.addPayment("0300-1", 100.5, "2026-12-02"), "NOT_WHOLE", "Amount 100.5");
  refusedWithCode(k.addPayment("0300-1", "500", "2026-12-02"), "NOT_A_NUMBER", "Amount \"500\"");
  refusedWithCode(k.addPayment("0300-1", undefined, "2026-12-02"), "NOT_A_NUMBER", "No amount");
  equal(k.getBalance("0300-1"), 1000, "Balance");
});
test("T30 (R2, R6) Payment dates: missing, bad and future dates are refused", () => {
  const k = shop(); k.addUdhaar("0300-1", 1000, "2026-12-01");
  refusedWithCode(k.addPayment("0300-1", 100), "DATE_INVALID", "No date");
  refusedWithCode(k.addPayment("0300-1", 100, "2026-02-30"), "DATE_INVALID", "30 February");
  refusedWithCode(k.addPayment("0300-1", 100, localDate(1)), "DATE_FUTURE", "Tomorrow");
  accepted(k.addPayment("0300-1", 100, localDate(0), "cash"), "Today, with note");
  equal(k.getBalance("0300-1"), 900, "Balance");
});
test("T31 (R6) Payment for a phone that does not exist gives 'Customer not found'", () => {
  const r = shop().addPayment("0300-9", 100, "2026-12-01");
  refusedWithCode(r, "NOT_FOUND", "Unknown phone"); equal(r.error, "Customer not found", "Message");
});

// Task 4 (R3, R7): saving and loading the data
function throwsBroken(fn, what) {
  let message = "";
  try { fn(); } catch (e) { message = e.message; }
  equal(message, "Saved data is broken", what);
}
function fullShop() {
  const k = shop(); accepted(k.addCustomer({ name: "Sara", phone: "0300-2", limit: 3000 }));
  k.addUdhaar("0300-1", 1500, "2026-12-01", "sugar"); k.addPayment("0300-1", 500, "2026-12-02", "cash");
  k.addUdhaar("0300-2", 200, "2026-12-03");
  return k;
}

test("T32 (R7) createKhata(k.getData()) gives the same balances and history", () => {
  const k = fullShop(); const k2 = createKhata(k.getData());
  equal(k2.getBalance("0300-1"), 1000, "Ahmed"); equal(k2.getBalance("0300-2"), 200, "Sara");
  equal(JSON.stringify(k2.getData()), JSON.stringify(k.getData()), "Saved data");
  refusedWithCode(k2.addCustomer({ name: "Ali", phone: "0300-1", limit: 100 }), "PHONE_TAKEN", "Loaded phone still taken");
});
test("T33 (R7) getData() has the planned shape", () => {
  const d = shop().getData();
  equal(d.version, 1, "Version"); equal(d.customers.length, 1, "Customers");
  equal(JSON.stringify(createKhata().getData()), JSON.stringify({ version: 1, customers: [] }), "Empty khata");
});
test("T34 (R7) Changing the object from getData() does not change the khata", () => {
  const k = fullShop(); const d = k.getData();
  d.customers[0].entries.push({ type: "udhaar", amount: 999, date: "2026-12-01", note: "" });
  d.customers.pop();
  equal(k.getBalance("0300-1"), 1000, "Ahmed"); equal(k.getBalance("0300-2"), 200, "Sara");
});
test("T35 (R7) Changing the saved object after loading does not change the khata", () => {
  const d = fullShop().getData(); const k = createKhata(d);
  d.customers[0].entries = [];
  equal(k.getBalance("0300-1"), 1000, "Balance");
});
test("T36 (R7) Broken saved data makes createKhata throw", () => {
  const good = () => fullShop().getData();
  throwsBroken(() => createKhata({}), "{}");
  throwsBroken(() => createKhata({ customers: "x" }), "customers: \"x\"");
  throwsBroken(() => createKhata("abc"), "Text");
  let d = good(); d.customers[0].entries[0].amount = -1; throwsBroken(() => createKhata(d), "Amount -1");
  d = good(); d.customers[0].entries[0].amount = 10.5; throwsBroken(() => createKhata(d), "Amount 10.5");
  d = good(); d.customers[0].entries[0].type = "gift"; throwsBroken(() => createKhata(d), "Unknown entry type");
  d = good(); d.customers[0].entries[0].date = "2026-02-30"; throwsBroken(() => createKhata(d), "Bad date");
  d = good(); d.customers[0].phone = "12345"; throwsBroken(() => createKhata(d), "Bad phone");
  d = good(); d.customers[1].phone = "0300-1"; throwsBroken(() => createKhata(d), "Same phone twice");
  d = good(); d.customers[0].name = "  "; throwsBroken(() => createKhata(d), "Empty name");
  d = good(); d.customers[0].limit = "5000"; throwsBroken(() => createKhata(d), "Limit as text");
  d = good(); delete d.customers[0].entries; throwsBroken(() => createKhata(d), "No entries list");
});
test("T37 (R3) getCustomers lists name, phone, limit and balance", () => {
  const list = fullShop().getCustomers();
  equal(list.length, 2, "Count");
  equal(JSON.stringify(list[0]), JSON.stringify({ name: "Ahmed", phone: "0300-1", limit: 5000, balance: 1000 }), "Ahmed");
  equal(list[1].balance, 200, "Sara balance");
});
test("T38 (R3) getHistory gives entries oldest first; unknown phone gives an empty list", () => {
  const k = fullShop(); const h = k.getHistory("0300-1");
  equal(h.length, 2, "Entries");
  equal(h[0].type, "udhaar", "First type"); equal(h[0].note, "sugar", "First note");
  equal(h[1].type, "payment", "Second type"); equal(h[1].date, "2026-12-02", "Second date");
  h.pop(); equal(k.getHistory("0300-1").length, 2, "Copy, not the real list");
  equal(k.getHistory("0300-9").length, 0, "Unknown phone");
});

// Task 10 (R8): changing the udhaar limit
test("T39 (R8) The limit can be raised and lowered", () => {
  const k = shop();
  accepted(k.editLimit("0300-1", 8000, "2026-12-05"), "Raise to 8,000"); equal(k.getCustomers()[0].limit, 8000, "Limit after raise");
  accepted(k.editLimit("0300-1", 2000, "2026-12-06"), "Lower to 2,000"); equal(k.getCustomers()[0].limit, 2000, "Limit after lower");
});
test("T40 (R8, R6) A bad new limit is refused and the limit stays the same", () => {
  const k = shop();
  refusedWithCode(k.editLimit("0300-1", 0, "2026-12-05"), "NOT_POSITIVE", "Limit 0");
  refusedWithCode(k.editLimit("0300-1", -5, "2026-12-05"), "NOT_POSITIVE", "Limit -5");
  refusedWithCode(k.editLimit("0300-1", 100.5, "2026-12-05"), "NOT_WHOLE", "Limit 100.5");
  refusedWithCode(k.editLimit("0300-1", "1500", "2026-12-05"), "NOT_A_NUMBER", "Limit \"1500\"");
  const r = k.editLimit("0300-1", undefined, "2026-12-05");
  refusedWithCode(r, "NOT_A_NUMBER", "No limit"); equal(r.error, "Limit must be a number", "Message");
  refusedWithCode(k.editLimit("0300-1", 6000, localDate(1)), "DATE_FUTURE", "Future date");
  equal(k.getCustomers()[0].limit, 5000, "Limit"); equal(k.getHistory("0300-1").length, 0, "History");
});
test("T41 (R8) The same limit again is refused with SAME_LIMIT", () => {
  const r = shop().editLimit("0300-1", 5000, "2026-12-05");
  refusedWithCode(r, "SAME_LIMIT", "Same limit"); equal(r.error, "The new limit is the same as the current limit", "Message");
});
test("T42 (R8, R6) Changing the limit of a phone that does not exist gives 'Customer not found'", () => {
  const r = shop().editLimit("0300-9", 6000, "2026-12-05");
  refusedWithCode(r, "NOT_FOUND", "Unknown phone"); equal(r.error, "Customer not found", "Message");
});
test("T43 (R3, R8) A limit change does not change the balance", () => {
  const k = shop(); k.addUdhaar("0300-1", 1500, "2026-12-01");
  k.editLimit("0300-1", 8000, "2026-12-02"); equal(k.getBalance("0300-1"), 1500, "After raise");
  k.editLimit("0300-1", 3000, "2026-12-03"); equal(k.getBalance("0300-1"), 1500, "After lower");
  equal(k.getCustomers()[0].balance, 1500, "Customer list balance");
});
test("T44 (R4, R5, R8) A limit below the balance stops new udhaar but payments still work", () => {
  const k = shop(); k.addUdhaar("0300-1", 4000, "2026-12-01");
  accepted(k.editLimit("0300-1", 3000, "2026-12-02"), "Lower below balance");
  const r = k.addUdhaar("0300-1", 1, "2026-12-03");
  refusedWithCode(r, "OVER_LIMIT", "Udhaar above lowered limit");
  equal(r.error, "Udhaar is over the limit. No more udhaar is allowed until a payment brings the balance below the limit", "Message");
  accepted(k.addPayment("0300-1", 1500, "2026-12-03"), "Payment"); equal(k.getBalance("0300-1"), 2500, "Balance");
  accepted(k.addUdhaar("0300-1", 500, "2026-12-04"), "Udhaar up to the new limit"); equal(k.getBalance("0300-1"), 3000, "Balance at limit");
});
test("T45 (R8) The history shows each limit change with from, to and date", () => {
  const k = shop(); k.addUdhaar("0300-1", 1000, "2026-12-01"); k.editLimit("0300-1", 8000, "2026-12-02");
  const h = k.getHistory("0300-1");
  equal(h.length, 2, "Entries"); equal(h[1].type, "limit", "Type");
  equal(h[1].from, 5000, "From"); equal(h[1].to, 8000, "To"); equal(h[1].date, "2026-12-02", "Date"); equal(h[1].note, "", "Note");
});
test("T46 (R7, R8) Limits and limit changes are saved and loaded; a broken limit entry is refused", () => {
  const k = shop(); k.addUdhaar("0300-1", 1000, "2026-12-01"); k.editLimit("0300-1", 8000, "2026-12-02");
  const k2 = createKhata(k.getData());
  equal(k2.getCustomers()[0].limit, 8000, "Loaded limit"); equal(k2.getBalance("0300-1"), 1000, "Loaded balance");
  equal(JSON.stringify(k2.getHistory("0300-1")), JSON.stringify(k.getHistory("0300-1")), "Loaded history");
  let d = k.getData(); d.customers[0].entries[1].from = 0; throwsBroken(() => createKhata(d), "from 0");
  d = k.getData(); d.customers[0].entries[1].to = "8000"; throwsBroken(() => createKhata(d), "to as text");
  d = k.getData(); delete d.customers[0].entries[1].to; throwsBroken(() => createKhata(d), "No to");
  d = k.getData(); d.customers[0].entries[1].date = "2026-13-01"; throwsBroken(() => createKhata(d), "Bad date");
});
