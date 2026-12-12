# plan.md: HOW we will build it

## Files
(What does each file do?)
- `index.html`: the page. Three forms (add customer, add udhaar, receive payment), the
  customer list, the history list, one message area under each form, one page message area
  at the top (broken saved data), and the note "Data is stored only in this browser".
  Loads `logic.js` then `ui.js` with normal script tags (no `type="module"`).
  Simple design for users above 30: big text (18px+), big buttons, clear labels.
  Layout: a CSS grid of three columns on screens 1000px wide or more, filling the screen
  height (column 1: add customer + customer list; column 2: choose customer, balance, udhaar
  and payment forms; column 3: history). Lists scroll inside their own box. Below 1000px the
  columns stack into one. Amount and date sit side by side to save height.
- `logic.js`: the rules R1 to R6 only. No page, no `localStorage`. Exposes `createKhata`
  and a small `formatRupees` helper that `ui.js` also uses (one place, no copies).
- `ui.js`: reads the forms, calls `logic.js`, shows messages and lists, and saves/loads
  data with `localStorage` (R7).
- `tests.js`: the given tests T1 to T8 (not changed) plus the R8 tests T9 to T13 at the
  bottom. The AI changes this file only when the client asks.
- `tests.html`, `test-tool.js`: given, not changed.

## Data
(What do we save, and what does it look like?)
- One `localStorage` key: `"miniKhata"`. The value is the JSON from `getData()`:
  ```
  {
    "version": 1,
    "customers": [
      {
        "name": "Ahmed",
        "phone": "0300-1",
        "limit": 5000,
        "entries": [
          { "type": "udhaar",  "amount": 1500, "date": "2026-12-01", "note": "" },
          { "type": "payment", "amount": 500,  "date": "2026-12-02", "note": "cash" },
          { "type": "limit",   "from": 5000, "to": 8000, "date": "2026-12-11", "note": "" }
        ]
      }
    ]
  }
  ```
- The balance is NOT saved. It is always worked out from the entries (R3), so it can never
  be out of step. Only `udhaar` and `payment` entries count; `limit` entries do not (R8).
- A `limit` entry (R8) records a limit change: `from` (old limit) and `to` (new limit), both
  whole rupees above 0, plus `date` and `note` (always `""`). The customer's `limit` is the
  current limit. `"version"` stays `1`: data saved before R8 has no `limit` entries and
  still loads the same way.
- Data is "broken" if it is not valid JSON or does not match this shape (no `customers`
  list, wrong types, bad phone, amount not a whole number above 0, unknown entry type, or a
  `limit` entry whose `from`/`to` is not a whole number above 0).

## Functions
(Which function follows which rule?)
- `createKhata(savedData)`: starts empty, or from `savedData`. Checks the shape first; if it
  is broken it throws `Error("Saved data is broken")` (R7). Keeps its own copy of the data.
- `addCustomer({ name, phone, limit })`: R1, R6. Name trimmed and not empty; phone matches
  `03XX-digits` (`/^03\d{2}-\d+$/`); phone not already used; limit checked by `checkRupees`.
- `addUdhaar(phone, amount, date, note)`: R2, R4, R6. Customer must exist; amount by
  `checkRupees`; date by `checkDate`; balance + amount must be ≤ limit.
- `addPayment(phone, amount, date, note)`: R2, R5, R6. Same checks; amount must be ≤ balance.
- `editLimit(phone, newLimit, date)`: R8, R6. Customer must exist; new limit by
  `checkRupees` (label "Limit"); date by `checkDate`; refused if the same as the current
  limit. Then sets the customer's `limit` and adds a `limit` entry. Returns `{ ok: true }`
  or a refusal, like the "add" functions. The page passes today's date.
- `getBalance(phone)`: R3. Sum of udhaar minus sum of payments; `0` for an unknown phone.
  `limit` entries are skipped (change to the already-done `balanceOf`, R8).
- `getCustomers()`: list of `{ name, phone, limit, balance }` for the page.
- `getHistory(phone)`: the customer's entries, oldest first, for the page (now also
  `limit` entries, R8).
- `getData()`: R7. A copy of the data to save (so the page cannot change it by accident).
- Shared helpers inside `logic.js` (used by all "add" functions, written once):
  - `checkRupees(value, label)`: R1, R2. Refuses non-numbers/text, decimals ("Whole rupees
    only"), 0 and negatives.
  - `checkDate(date)`: R2. Must be `YYYY-MM-DD`, a real date, not after today (local time).
  - `findCustomer(phone)`, `fail(code, error)` → `{ ok: false, code, error }`.
  - `formatRupees(n)` → `"Rs 1,500"`.
- Every "add" function and `editLimit` checks everything first and changes data only at the very end, so a
  refusal changes nothing (R6).
- Refusal codes and messages (R6):
  | code | message |
  |---|---|
  | `NAME_REQUIRED` | Please enter the customer's name |
  | `PHONE_FORMAT` | Phone must look like 0300-1234567 |
  | `PHONE_TAKEN` | This phone number is already used by another customer |
  | `NOT_A_NUMBER` | Limit / Amount must be a number |
  | `NOT_WHOLE` | Whole rupees only |
  | `NOT_POSITIVE` | Limit / Amount must be more than 0 |
  | `DATE_INVALID` | Please enter a date like 2026-12-09 |
  | `DATE_FUTURE` | Date cannot be in the future |
  | `NOT_FOUND` | Customer not found |
  | `OVER_LIMIT` | Udhaar is over the limit. Up to Rs X more is allowed |
  | `OVER_LIMIT` (no room left, R8) | Udhaar is over the limit. No more udhaar is allowed until a payment brings the balance below the limit |
  | `SAME_LIMIT` | The new limit is the same as the current limit |
  | `OVER_BALANCE` | Payment is more than the balance (Rs X) |
- In `ui.js` (R7):
  - `loadData()`: reads `"miniKhata"`; if missing → empty khata; if broken → show a message,
    leave the saved data untouched, and block all saving.
  - Before each change: load again (two tabs stay correct), make the change, then `saveData()`.
  - `saveData()`: `localStorage.setItem` inside try/catch. If it fails → "Could not save" and
    show the last saved data again (change undone on screen).
  - Listen to the `storage` event so the other tab's list refreshes.
  - Buttons are disabled while saving; form cleared after success, kept after a refusal;
    date box defaults to today with `max` = today.
- In `ui.js` and `index.html` (R8): a "Change limit" form in the middle column, under
  "Balance · Limit": one "New limit (Rs)" box and a "Change limit" button in one row, with
  its own message area. It uses the same `onSubmit` / `finish` helpers as the other forms.
  The history table shows a `limit` entry as Type "Limit", Amount = new limit, Note =
  "Changed from Rs X".

## How we will test
- Open `tests.html` in the browser. All tests must pass:
  - T1 to T8 (given, not changed).
  - T9 to T13 (R8): raising the limit; a limit of 0, -5, 100.5 or `"1500"` refused; the
    same limit refused; unknown phone → "Customer not found"; a limit below the balance
    keeps the balance, refuses udhaar and accepts payments; a limit change is in the
    history and survives save/load.
- The other agreed details (empty/space name, bad phone, limit/amount as text, decimal, 0,
  negative; missing and future date; `getBalance` of an unknown phone is 0; payment when
  balance is 0; refusal codes; save/load; broken saved data; R8 empty limit, `SAME_LIMIT`
  code and broken `limit` entries) are checked against `logic.js` in a scratch script
  outside the project, and by hand on `index.html`.
- Manual checks on `index.html` for the page (R6, R7): messages shown, refresh keeps data,
  two tabs, broken data in `localStorage` (edit it in DevTools), full storage / save failure.
