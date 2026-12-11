// logic.js: the rules of Mini Khata (R1 to R6, R8).
// This file must not touch the page or localStorage.

// ---------- Shared helpers (written once, used by every "add" function) ----------

// A refusal (R6): a short code plus an English message that says what to fix.
function fail(code, error) {
  return { ok: false, code: code, error: error };
}

// Checks a limit or an amount in whole rupees (R1, R2).
// Returns null when the value is fine, or a refusal when it is not.
function checkRupees(value, label) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return fail("NOT_A_NUMBER", label + " must be a number");
  }
  if (!Number.isInteger(value)) {
    return fail("NOT_WHOLE", "Whole rupees only");
  }
  if (value <= 0) {
    return fail("NOT_POSITIVE", label + " must be more than 0");
  }
  return null;
}

// Shows a number of rupees like "Rs 1,500". Used by ui.js too.
function formatRupees(amount) {
  const sign = amount < 0 ? "-" : "";
  const digits = String(Math.abs(amount)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return "Rs " + sign + digits;
}

// Today's date as "YYYY-MM-DD" in the shop's local time (not UTC).
function todayLocal() {
  const now = new Date();
  const pad = function (n) { return String(n).padStart(2, "0"); };
  return now.getFullYear() + "-" + pad(now.getMonth() + 1) + "-" + pad(now.getDate());
}

// True when the date is written "YYYY-MM-DD" and is a real calendar day.
function isRealDate(date) {
  const parts = typeof date === "string" ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(date) : null;
  if (!parts) {
    return false;
  }
  const year = Number(parts[1]);
  const month = Number(parts[2]);
  const day = Number(parts[3]);
  const real = new Date(year, month - 1, day);
  return real.getFullYear() === year && real.getMonth() === month - 1 && real.getDate() === day;
}

// Checks the date of an udhaar or payment (R2).
// Must be "YYYY-MM-DD", a real calendar date, and not after today.
// Returns null when the date is fine, or a refusal when it is not.
function checkDate(date) {
  if (!isRealDate(date)) {
    return fail("DATE_INVALID", "Please enter a date like 2026-12-09");
  }
  if (date > todayLocal()) {
    return fail("DATE_FUTURE", "Date cannot be in the future");
  }
  return null;
}

const PHONE_PATTERN = /^03\d{2}-\d+$/;
// Entries that change the balance. A "limit" entry (R8) only records a limit change.
const MONEY_TYPES = ["udhaar", "payment"];

// A deep copy, so outside code cannot change the khata's data by accident (R7).
function copyOf(value) {
  return JSON.parse(JSON.stringify(value));
}

// ---------- Checking saved data (R7) ----------

function isValidEntry(entry) {
  if (entry === null || typeof entry !== "object" || !isRealDate(entry.date) || typeof entry.note !== "string") {
    return false;
  }
  if (entry.type === "limit") {
    return checkRupees(entry.from, "Limit") === null && checkRupees(entry.to, "Limit") === null;
  }
  return MONEY_TYPES.indexOf(entry.type) !== -1 && checkRupees(entry.amount, "Amount") === null;
}

function isValidCustomer(customer) {
  return customer !== null && typeof customer === "object" &&
    typeof customer.name === "string" && customer.name.trim() !== "" &&
    typeof customer.phone === "string" && PHONE_PATTERN.test(customer.phone) &&
    checkRupees(customer.limit, "Limit") === null &&
    Array.isArray(customer.entries) && customer.entries.every(isValidEntry);
}

// True when saved data has the shape that getData() gives, with no repeated phone.
function isValidData(saved) {
  if (saved === null || typeof saved !== "object" || !Array.isArray(saved.customers)) {
    return false;
  }
  if (!saved.customers.every(isValidCustomer)) {
    return false;
  }
  const phones = saved.customers.map(function (c) { return c.phone; });
  return phones.every(function (phone, i) { return phones.indexOf(phone) === i; });
}

// ---------- The khata ----------

// savedData is optional. Broken saved data throws, so the page can keep the old
// data untouched and block saving (R7).
function createKhata(savedData) {
  if (savedData !== undefined && savedData !== null && !isValidData(savedData)) {
    throw new Error("Saved data is broken");
  }
  const data = savedData
    ? { version: 1, customers: copyOf(savedData.customers) }
    : { version: 1, customers: [] };

  function findCustomer(phone) {
    return data.customers.find(function (c) { return c.phone === phone; }) || null;
  }

  // R1, R6: check everything first, change data only at the very end.
  function addCustomer(input) {
    const details = input || {};
    const name = typeof details.name === "string" ? details.name.trim() : "";
    const phone = details.phone;

    if (name === "") {
      return fail("NAME_REQUIRED", "Please enter the customer's name");
    }
    if (typeof phone !== "string" || !PHONE_PATTERN.test(phone)) {
      return fail("PHONE_FORMAT", "Phone must look like 0300-1234567");
    }
    if (findCustomer(phone)) {
      return fail("PHONE_TAKEN", "This phone number is already used by another customer");
    }
    const limitProblem = checkRupees(details.limit, "Limit");
    if (limitProblem) {
      return limitProblem;
    }

    data.customers.push({ name: name, phone: phone, limit: details.limit, entries: [] });
    return { ok: true };
  }

  // R3: all udhaar minus all payments, worked out from the entries.
  // Limit changes (R8) do not change the balance.
  function balanceOf(customer) {
    return customer.entries.reduce(function (sum, entry) {
      if (entry.type === "udhaar") {
        return sum + entry.amount;
      }
      if (entry.type === "payment") {
        return sum - entry.amount;
      }
      return sum;
    }, 0);
  }

  // R3: 0 for a phone that does not exist.
  function getBalance(phone) {
    const customer = findCustomer(phone);
    return customer ? balanceOf(customer) : 0;
  }

  // Checks shared by udhaar, payment and limit change (R2, R6, R8).
  // label is "Amount" (the default) or "Limit", for the messages.
  // Returns { customer } when all is fine, or a refusal.
  function checkEntry(phone, amount, date, label) {
    const customer = findCustomer(phone);
    if (!customer) {
      return fail("NOT_FOUND", "Customer not found");
    }
    const problem = checkRupees(amount, label || "Amount") || checkDate(date);
    if (problem) {
      return problem;
    }
    return { customer: customer };
  }

  // Saves an entry. Called only after every check has passed (R6).
  function saveEntry(customer, type, amount, date, note) {
    customer.entries.push({
      type: type,
      amount: amount,
      date: date,
      note: typeof note === "string" ? note.trim() : ""
    });
    return { ok: true };
  }

  // R2, R4, R6: udhaar may take the balance up to the limit, not above it.
  function addUdhaar(phone, amount, date, note) {
    const checked = checkEntry(phone, amount, date);
    if (!checked.customer) {
      return checked;
    }
    const room = checked.customer.limit - balanceOf(checked.customer);
    if (room <= 0) {
      // R8: the limit may be at or below the balance after a limit change.
      return fail("OVER_LIMIT", "Udhaar is over the limit. No more udhaar is allowed until a payment brings the balance below the limit");
    }
    if (amount > room) {
      return fail("OVER_LIMIT", "Udhaar is over the limit. Up to " + formatRupees(room) + " more is allowed");
    }
    return saveEntry(checked.customer, "udhaar", amount, date, note);
  }

  // R2, R5, R6: a payment cannot be more than the balance.
  function addPayment(phone, amount, date, note) {
    const checked = checkEntry(phone, amount, date);
    if (!checked.customer) {
      return checked;
    }
    const balance = balanceOf(checked.customer);
    if (amount > balance) {
      return fail("OVER_BALANCE", "Payment is more than the balance (" + formatRupees(balance) + ")");
    }
    return saveEntry(checked.customer, "payment", amount, date, note);
  }

  // R8, R6: change the limit. The balance does not change; a limit below the
  // balance is allowed (it only stops new udhaar, R4). The change goes in the history.
  function editLimit(phone, newLimit, date) {
    const checked = checkEntry(phone, newLimit, date, "Limit");
    if (!checked.customer) {
      return checked;
    }
    const customer = checked.customer;
    if (newLimit === customer.limit) {
      return fail("SAME_LIMIT", "The new limit is the same as the current limit");
    }
    customer.entries.push({ type: "limit", from: customer.limit, to: newLimit, date: date, note: "" });
    customer.limit = newLimit;
    return { ok: true };
  }

  // For the customer list on the page: name, phone, limit and balance (R3).
  function getCustomers() {
    return data.customers.map(function (c) {
      return { name: c.name, phone: c.phone, limit: c.limit, balance: balanceOf(c) };
    });
  }

  // A customer's udhaar and payments, oldest first. Empty for an unknown phone.
  function getHistory(phone) {
    const customer = findCustomer(phone);
    return customer ? copyOf(customer.entries) : [];
  }

  // R7: a copy of the data to save.
  function getData() {
    return copyOf(data);
  }

  return {
    addCustomer: addCustomer,
    addUdhaar: addUdhaar,
    addPayment: addPayment,
    editLimit: editLimit,
    getBalance: getBalance,
    getCustomers: getCustomers,
    getHistory: getHistory,
    getData: getData
  };
}
