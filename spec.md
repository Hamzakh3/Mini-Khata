# spec.md: WHAT we are building

## Goal
A shop owner in Karachi keeps udhaar in a paper khata and makes mistakes.
Mini Khata is a simple web page that shows who owes the shop how much,
and refuses entries that break the shop's rules.

## Features
- Add a customer (name, phone, udhaar limit).
- Add udhaar for a customer (amount, date, optional note).
- Receive a payment from a customer (amount, date, optional note).
- Show every customer with their balance. The phone is shown next to each name.
- Show each customer's history: a list of their udhaar and payments with dates and notes.
- Change a customer's udhaar limit (R8). Each change is shown in their history.
- All page text (buttons, labels, messages) is in English only.

## Rules
(Same numbers as client-brief.md. Details agreed with the client are listed under each rule.)
- R1: A customer needs a name, a phone number and an udhaar limit (whole rupees, above 0). Two customers cannot have the same phone number.
  - The name cannot be empty or only spaces. Two customers may have the same name.
  - The phone must be `03XX-` followed by one or more digits (e.g. `0300-1`, `0321-1234567`).
- R2: Udhaar and payment amounts are whole rupees, more than 0.
  - Amounts and limits must be numbers. Text (e.g. `"1500"`) is refused.
  - Decimals (e.g. `100.5`) are refused with "Whole rupees only". No rounding.
  - Every udhaar and payment needs a date (`YYYY-MM-DD`). A future date is refused.
    "Today" uses the shop's local time, not UTC. Old dates are allowed.
  - The note is optional text.
- R3: Balance = all udhaar minus all payments. Each customer has a separate balance.
  - `getBalance` returns `0` for a phone that does not exist.
- R4: New udhaar cannot take the balance above the limit. Exactly at the limit is allowed.
- R5: A payment cannot be more than the balance. (So a payment when the balance is 0 is refused.)
- R6: If something is refused, nothing changes and the page shows a clear message.
  - Udhaar or payment for a phone that does not exist → "Customer not found".
  - Each refusal has a short code and an English message, e.g.
    `{ ok: false, code: "OVER_LIMIT", error: "Udhaar is over the limit" }`.
    The page shows the English message.
  - Messages say what to fix (e.g. "Limit must be more than 0"), not just "Invalid".
- R7: The data is still there after refreshing the page.
  - Data is stored only in this browser. The page says so.
  - The saved data is read again before each change, so two open tabs do not overwrite each other.
  - If saving fails, the page shows "Could not save" and the change is undone on screen.
  - If the saved data is broken, the page shows a message, keeps the old data untouched,
    and blocks saving so nothing is lost.
- R8: The shop owner can change a customer's udhaar limit.
  - The new limit follows the same rules as in R1: whole rupees, more than 0, a number.
  - A new limit that is the same as the current limit is refused (nothing would change).
  - A new limit lower than the current balance is allowed. The balance does not change, but
    no new udhaar is allowed until payments bring the balance below the limit (R4).
    Payments still work as usual (R5).
  - Each change is recorded with the date (today) and shown in the history, e.g.
    "Limit changed from Rs 5,000 to Rs 8,000". It does not change the balance (R3).
  - Changing the limit of a phone that does not exist → "Customer not found" (R6).

## Page behaviour
- The date box is set to today by default and cannot pick a future date.
- A button is disabled while its entry is being saved (no double entries).
- After a success the form is cleared. After a refusal the form keeps its values so they can be fixed.
- Amounts are shown like `Rs 1,500`.
- On a laptop or bigger screen the page has three columns side by side, so every section is
  visible without scrolling the page:
  1. Add customer, with the customer list under it.
  2. Choose a customer (with their balance and limit), Change limit, Add udhaar and
     Receive payment.
  3. The chosen customer's history (udhaar, payments and limit changes).
  Long lists scroll inside their own box. On a phone the columns are shown one under another.
- Each form shows its own message (refusal, success or "Could not save") just under its
  button. A message about the whole page (saved data is broken) is shown at the top.

## Edge cases
- Empty name, or a name with only spaces → refused (R1).
- Phone not in `03XX-digits` format → refused (R1).
- Phone already used by another customer → refused (R1).
- Limit or amount that is 0, negative, a decimal, text or empty → refused (R1, R2).
- Udhaar or payment for a phone that does not exist → "Customer not found" (R6).
- Missing, badly written or future date → refused (R2).
- Udhaar that would go above the limit → refused, balance unchanged (R4, R6).
- Payment above the balance, or any payment when the balance is 0 → refused (R5, R6).
- Saved data is broken → message, old data kept, saving blocked (R7).
- Saving fails → "Could not save", change undone on screen (R6, R7).
- Two tabs open → data read again before each change (R7).
- New limit that is 0, negative, a decimal, text or empty → refused (R8).
- New limit the same as the current limit → refused (R8).
- New limit below the current balance → accepted; new udhaar refused until the balance is
  below the limit; payments still accepted (R4, R5, R8).
- Change limit for a phone that does not exist → "Customer not found" (R8).

## Not included
- Login, online payment, SMS.
- Editing or deleting customers, udhaar or payments, except changing the udhaar limit (R8).
  (A mistake is fixed by a payment with a note like "correction".)
- Backup or export of the data.
- Urdu or any other language (English only).

## Change log
- Version 1 (2026-12-10): first version, from client-brief.md and the client's answers.
  Added: phone format `03XX-digits`; text and decimal amounts refused; required date with
  no future dates (local time); optional note; "Customer not found"; `getBalance` returns 0
  for an unknown phone; error code + message; history list; English/Urdu for all page text;
  saving safety (broken data kept, failed save undone, two tabs).
- Version 2 (2026-12-10): removed the English/Urdu language switch. The page is English only.
- Version 3 (2026-12-11): page layout changed from one column to three columns side by side
  (no page scrolling on a laptop); each form has its own message area.
- Version 4 (2026-12-11): client added R8, change a customer's udhaar limit. Agreed: same
  checks as R1; same limit refused; a limit below the balance is allowed (blocks new udhaar
  only); each change is shown in the history with its date; the form is in the middle column.
