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
test("T9 (R8) Raising the limit to 8,000 allows udhaar up to 8,000", () => {
  const k = shop(); accepted(k.editLimit("0300-1", 8000, "2026-12-01")); accepted(k.addUdhaar("0300-1", 8000, "2026-12-02")); equal(k.getBalance("0300-1"), 8000, "Balance");
});
test("T10 (R8, R6) A limit of 0, -5, 100.5 or \"1500\" is refused and the limit stays the same", () => {
  const k = shop(); refused(k.editLimit("0300-1", 0, "2026-12-01"), "Limit 0"); refused(k.editLimit("0300-1", -5, "2026-12-01"), "Limit -5"); refused(k.editLimit("0300-1", 100.5, "2026-12-01"), "Limit 100.5"); refused(k.editLimit("0300-1", "1500", "2026-12-01"), "Limit \"1500\"");
  equal(k.getCustomers()[0].limit, 5000, "Limit");
});
test("T11 (R8) The same limit again is refused, and an unknown phone gives 'Customer not found'", () => {
  const k = shop(); refused(k.editLimit("0300-1", 5000, "2026-12-01"), "Same limit"); equal(k.editLimit("0300-9", 6000, "2026-12-01").error, "Customer not found", "Unknown phone");
});
test("T12 (R8, R3, R4, R5) A limit below the balance keeps the balance, refuses udhaar and still accepts payments", () => {
  const k = shop(); k.addUdhaar("0300-1", 4000, "2026-12-01"); accepted(k.editLimit("0300-1", 3000, "2026-12-02")); equal(k.getBalance("0300-1"), 4000, "Balance after limit change");
  refused(k.addUdhaar("0300-1", 1, "2026-12-03"), "Udhaar"); accepted(k.addPayment("0300-1", 1500, "2026-12-03"), "Payment"); equal(k.getBalance("0300-1"), 2500, "Balance");
});
test("T13 (R8, R7) A limit change is in the history and is kept after saving and loading", () => {
  const k = shop(); k.editLimit("0300-1", 8000, "2026-12-01"); const h = createKhata(k.getData()).getHistory("0300-1");
  equal(h.length, 1, "History"); equal(h[0].type, "limit", "Type"); equal(h[0].from, 5000, "From"); equal(h[0].to, 8000, "To");
});
