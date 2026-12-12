# tasks.md: small steps in order

Write 5 to 8 tasks. Each one needs its rule numbers and a check.

- [x] Task 1 (R1, R6): In `logic.js`, write `createKhata()` (empty start), the shared helpers
  (`fail`, `checkRupees`, `findCustomer`, `formatRupees`) and `addCustomer`.
  Check: in `tests.html`, T3 passes. New tests T9+ pass: empty or space-only name, bad phone
  (`"0300"`, `"1234-5"`), limit 0 / -5 / 100.5 / `"1500"` are refused with a `code` and a clear
  `error`; same name with a different phone is accepted.
- [x] Task 2 (R2, R3, R4, R6): In `logic.js`, write `checkDate`, `addUdhaar` and `getBalance`.
  Check: T1, T4, T5, T6, T8 pass. New tests pass: decimal, text, missing date, bad date and
  future date are refused; unknown phone → "Customer not found"; `getBalance` of an unknown
  phone is 0; balance stays the same after every refusal.
- [x] Task 3 (R2, R3, R5, R6): In `logic.js`, write `addPayment`.
  Check: T2 and T7 pass. New tests pass: payment when the balance is 0 is refused; payment
  exactly equal to the balance is accepted and makes it 0; same amount/date checks as udhaar.
- [x] Task 4 (R3, R7): In `logic.js`, write `getData`, `getCustomers`, `getHistory`, and
  loading from `savedData` with the broken-data check.
  Check: new tests pass: `createKhata(k.getData())` gives the same balances and history;
  changing the object from `getData()` does not change the khata; broken data
  (`{}`, `{ customers: "x" }`, an amount of -1) makes `createKhata` throw. All tests T1+ pass.
- [x] Task 5 (R1, R3, R6): Write `index.html` and `ui.js` for the add-customer form and the
  customer list (name, phone, balance like `Rs 1,500`) and the message area. No saving yet.
  Check: by hand in the browser: add a customer → shows in the list; a bad entry shows the
  English message and the form keeps its values; success clears the form. Big text, simple
  layout.
- [x] Task 6 (R2, R3, R4, R5, R6): Add the udhaar and payment forms (customer, amount, date,
  note) and the history list for a chosen customer.
  Check: by hand: date box defaults to today and cannot pick a future day; over-limit udhaar
  and over-balance payment show their messages and the balance does not change; history shows
  every entry with date and note; button is disabled while saving.
- [x] Task 7 (R6, R7): In `ui.js`, add saving and loading with `localStorage`, reload before
  each change, the `storage` event, "Could not save", and the broken-data block. Show "Data is
  stored only in this browser".
  Check: by hand: refresh → data still there; two tabs → no entry is lost; set `miniKhata` to
  `"abc"` in DevTools → message shown, saved value not changed, saving blocked; make
  `setItem` fail → "Could not save" and the screen goes back to the saved data.
- [x] Task 8 (R1 to R7): Final check.
  Check: `tests.html` shows all tests passing; walk through every line of "Edge cases" in
  `spec.md` on `index.html`; `test-tool.js`, `tests.html` and T1 to T8 are unchanged
  (`git diff`).
- [x] Task 9 (spec version 3): Change `index.html` and `ui.js` to the three-column layout and
  give each form its own message area. No rule in `logic.js` changes.
  Check: by hand at a laptop size (1366x768) every section is visible without scrolling the
  page; a long customer list or history scrolls inside its own box; on a phone width the
  columns stack; each form's refusal, success and "Could not save" show under that form;
  broken saved data still shows its message at the top; all tests in `tests.html` still pass.
- [x] Task 10 (R8, R3, R4, R6, R7): In `logic.js`, write `editLimit`; make `balanceOf` skip
  `limit` entries; give the over-limit message for "no room left"; accept `limit` entries in
  the saved-data check.
  Check: T1 to T8 still pass, and the R8 tests T9 to T13 in `tests.js` pass. The rest is
  checked against `logic.js` with a scratch script outside the project: limit raised and lowered; new limit 0 /
  -5 / 100.5 / `"1500"` / empty refused with a code; same limit → `SAME_LIMIT`; unknown phone
  → "Customer not found"; balance unchanged after a limit change; limit below balance →
  udhaar refused with the "no room left" message, payment accepted; history shows a `limit`
  entry with `from`, `to` and date; `createKhata(k.getData())` keeps limits and limit
  entries; a `limit` entry with a bad `from` / `to` makes `createKhata` throw.
- [x] Task 11 (R8, R6, R7): Add the "Change limit" form to the middle column and show limit
  changes in the history table.
  Check: by hand: change the limit → Balance · Limit and the history update, the form clears;
  a bad or same limit shows its message under the Change limit form and keeps the value;
  "Could not save" works for this form too; at 1366x768 the page itself still does not scroll.
- [x] Task 12 (R1 to R8): Final check again.
  Check: `tests.html` shows T1 to T13 passing; the other R8 checks from Task 10 still pass
  in the scratch script; walk through every line of "Edge cases" in
  `spec.md` (including the new R8 lines) on `index.html`; `test-tool.js`, `tests.html` and
  T1 to T8 are unchanged.
