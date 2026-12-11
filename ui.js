// ui.js: the page. Reads the forms, calls logic.js, shows the results,
// and saves the data with localStorage (R7).

const STORAGE_KEY = "miniKhata";
const BROKEN_MESSAGE = "The saved data is broken. It has been kept as it is, and saving is turned off so nothing is lost.";
const UNREADABLE_MESSAGE = "Could not read the saved data. Saving is turned off so nothing is lost.";
const SAVE_FAILED_MESSAGE = "Could not save";

const ENTRY_NAMES = { udhaar: "Udhaar", payment: "Payment", limit: "Limit" };

let khata = createKhata();
let savingBlocked = false;

// ---------- Shared page helpers ----------

function byId(id) {
  return document.getElementById(id);
}

// Puts a message in a message box. An empty text hides the box.
function setMessage(box, text, kind) {
  box.textContent = text;
  box.className = "message " + kind;
}

// A message about the whole page (broken saved data), shown at the top.
function showPageMessage(text, kind) {
  setMessage(byId("page-message"), text, kind);
}

// A form's own message (R6): a refusal, a success or "Could not save",
// shown under that form's button. Old messages of the other forms are cleared,
// so only the latest one is on screen.
function showFormMessage(form, text, kind) {
  document.querySelectorAll("form .message").forEach(function (box) {
    setMessage(box, "", "");
  });
  const box = form.querySelector(".message");
  setMessage(box, text, kind);
  box.scrollIntoView({ block: "nearest" });
}

// A number box gives text. An empty box gives undefined, so logic.js
// can say "must be a number". Decimals are kept, so logic.js can refuse them.
function readNumber(input) {
  const text = input.value.trim();
  return text === "" ? undefined : Number(text);
}

// Makes a table cell. textContent is used so a name or note can never run as HTML.
function cell(text, className) {
  const td = document.createElement("td");
  td.textContent = text;
  if (className) {
    td.className = className;
  }
  return td;
}

// Fills a table body with one row per item, and shows either the table
// or the "nothing yet" text.
function fillTable(tableId, bodyId, emptyId, items, makeCells) {
  const rows = byId(bodyId);
  rows.replaceChildren();
  items.forEach(function (item) {
    const row = document.createElement("tr");
    row.append.apply(row, makeCells(item));
    rows.append(row);
  });
  byId(tableId).hidden = items.length === 0;
  byId(emptyId).hidden = items.length !== 0;
}

// Date boxes: today by default, and no future day can be picked (R2).
// Run again after each success, so a page left open past midnight stays right.
function setDateBoxes() {
  const today = todayLocal();
  document.querySelectorAll("input[type=date]").forEach(function (input) {
    input.max = today;
    input.defaultValue = today;
  });
}

// ---------- Saving and loading (R7) ----------

// Turns saving on or off. While off, every button stays disabled.
function setSavingBlocked(blocked, message) {
  savingBlocked = blocked;
  document.querySelectorAll("form button").forEach(function (button) {
    button.disabled = blocked;
  });
  if (blocked) {
    showPageMessage(message, "error");
  }
}

// Reads the saved data into the khata. Missing data gives an empty khata.
// Broken data is never overwritten: the old khata stays on screen and
// saving is blocked. Returns true when saving is allowed.
function loadData() {
  let text;
  try {
    text = localStorage.getItem(STORAGE_KEY);
  } catch (e) {
    setSavingBlocked(true, UNREADABLE_MESSAGE);
    return false;
  }
  try {
    khata = createKhata(text === null ? undefined : JSON.parse(text));
  } catch (e) {
    setSavingBlocked(true, BROKEN_MESSAGE);
    return false;
  }
  if (savingBlocked) {
    // The data was fixed (for example in another tab), so saving is safe again.
    setSavingBlocked(false);
    showPageMessage("", "");
  }
  return true;
}

// Returns true when the data was saved.
function saveData() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(khata.getData()));
    return true;
  } catch (e) {
    return false;
  }
}

// Runs a form's action with its button disabled, so one click makes one entry.
// The saved data is read again first, so two open tabs do not overwrite each other.
function onSubmit(formId, action) {
  const form = byId(formId);
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    const button = form.querySelector("button");
    if (button.disabled) {
      return;
    }
    button.disabled = true;
    try {
      if (loadData()) {
        action(form);
      } else {
        showAll();
      }
    } finally {
      button.disabled = savingBlocked;
    }
  });
}

// After an "add": a refusal keeps the form so it can be fixed (R6).
// A success is saved; if saving fails the change is undone on screen and the
// form is kept so it can be tried again (R7). Returns true when all went well.
function finish(form, result, successText) {
  if (!result.ok) {
    showFormMessage(form, result.error, "error");
    return false;
  }
  if (!saveData()) {
    loadData();
    showAll();
    showFormMessage(form, SAVE_FAILED_MESSAGE, "error");
    return false;
  }
  showFormMessage(form, successText, "success");
  form.reset();
  setDateBoxes();
  showAll();
  return true;
}

// ---------- Showing the data (R3) ----------

function chosenCustomer() {
  const phone = byId("chosen-customer").value;
  return khata.getCustomers().find(function (c) { return c.phone === phone; }) || null;
}

function showCustomers() {
  fillTable("customer-table", "customer-list", "no-customers", khata.getCustomers(), function (c) {
    return [cell(c.name), cell(c.phone, "nowrap"), cell(formatRupees(c.balance), "money")];
  });
}

// The "Customer" box. The phone is shown too, because two customers may share a name.
function showChooser() {
  const select = byId("chosen-customer");
  const chosen = select.value;
  const options = [new Option("Choose a customer", "")];
  khata.getCustomers().forEach(function (c) {
    options.push(new Option(c.name + " (" + c.phone + ")", c.phone));
  });
  select.replaceChildren.apply(select, options);
  select.value = chosen;
}

function showChosen() {
  const customer = chosenCustomer();
  byId("customer-panel").hidden = !customer;
  byId("choose-hint").hidden = Boolean(customer);
  byId("history-name").textContent = customer ? customer.name + " (" + customer.phone + ")" : "";
  if (!customer) {
    byId("no-history").textContent = "Choose a customer to see their history.";
    fillTable("history-table", "history-list", "no-history", [], null);
    return;
  }
  byId("no-history").textContent = "No udhaar or payments yet.";
  byId("chosen-balance").textContent = formatRupees(customer.balance);
  byId("chosen-limit").textContent = formatRupees(customer.limit);
  fillTable("history-table", "history-list", "no-history", khata.getHistory(customer.phone), historyCells);
}

// One history row. A limit change (R8) shows the new limit and what it was before.
function historyCells(e) {
  const isLimit = e.type === "limit";
  return [
    cell(e.date, "nowrap"),
    cell(ENTRY_NAMES[e.type]),
    cell(formatRupees(isLimit ? e.to : e.amount), "money"),
    // A no-break space keeps "Rs" and the number on one line.
    cell(isLimit ? "Changed from " + formatRupees(e.from).replace(" ", "\u00a0") : e.note)
  ];
}

function showAll() {
  showCustomers();
  showChooser();
  showChosen();
}

// ---------- Forms (R1, R2, R4, R5, R6) ----------

onSubmit("customer-form", function (form) {
  const name = byId("customer-name").value;
  const result = khata.addCustomer({
    name: name,
    phone: byId("customer-phone").value.trim(),
    limit: readNumber(byId("customer-limit"))
  });
  if (finish(form, result, "Customer added: " + name.trim())) {
    byId("customer-name").focus();
  }
});

// A form for the chosen customer (udhaar, payment, change limit).
// action gets the form and the chosen customer.
function onCustomerForm(formId, action) {
  onSubmit(formId, function (form) {
    const customer = chosenCustomer();
    if (!customer) {
      // The saved data changed in another tab and this customer is gone.
      showAll();
      return;
    }
    action(form, customer);
  });
}

// Udhaar and payment forms work the same way; only the khata function and
// the success text differ.
function onEntry(formId, addName, successText) {
  onCustomerForm(formId, function (form, customer) {
    const amount = readNumber(form.elements.amount);
    const result = khata[addName](customer.phone, amount, form.elements.date.value, form.elements.note.value);
    finish(form, result, successText(formatRupees(amount), customer.name));
  });
}

// R8: the change is dated today.
onCustomerForm("limit-form", function (form, customer) {
  const limit = readNumber(form.elements.limit);
  const result = khata.editLimit(customer.phone, limit, todayLocal());
  finish(form, result, "Limit for " + customer.name + " changed to " + formatRupees(limit));
});

onEntry("udhaar-form", "addUdhaar", function (rupees, name) {
  return "Udhaar of " + rupees + " added for " + name;
});
onEntry("payment-form", "addPayment", function (rupees, name) {
  return "Payment of " + rupees + " received from " + name;
});

byId("chosen-customer").addEventListener("change", showChosen);

// Another tab saved a change: show it here too (R7).
window.addEventListener("storage", function (event) {
  if (event.key === STORAGE_KEY || event.key === null) {
    loadData();
    showAll();
  }
});

setDateBoxes();
loadData();
showAll();
