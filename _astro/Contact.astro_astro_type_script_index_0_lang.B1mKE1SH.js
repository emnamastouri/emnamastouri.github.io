let installed = false;
function initForms() {
  if (installed) return;
  installed = true;
  document.addEventListener("submit", (e) => {
    const form = e.target?.closest?.("form[data-form]");
    if (form) void handleSubmit(form, e);
  });
}
async function handleSubmit(form, e) {
  const status = form.querySelector(".form-status");
  const button = form.querySelector("button[type=submit]");
  const d = form.dataset;
  const data = new FormData(form);
  if (data.get("botcheck") === "on") {
    e.preventDefault();
    return;
  }
  const fields = Object.fromEntries(data);
  const subject = `${d.subject} ${fields.name ?? ""}`.trim();
  if (d.ready !== "yes") {
    e.preventDefault();
    const { message, name, email, botcheck, access_key, ...rest } = fields;
    const extra = Object.entries(rest).map(([k, v]) => `${k}: ${v}`).join("\n");
    const body = `${message}

${name} (${email})${extra ? "\n" + extra : ""}`;
    status.textContent = d.mailto || "";
    window.location.href = `mailto:${d.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    return;
  }
  e.preventDefault();
  button.disabled = true;
  button.textContent = d.sending || "…";
  status.textContent = "";
  status.className = "form-status";
  try {
    const res = await fetch(form.action, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ ...fields, subject })
    });
    const json = await res.json();
    if (!res.ok || !json.success) throw new Error("send failed");
    status.textContent = d.sent || "";
    status.classList.add("is-ok");
    form.reset();
  } catch {
    status.textContent = d.error || "";
    status.classList.add("is-error");
  } finally {
    button.disabled = false;
    button.textContent = d.send || "";
  }
}

initForms();
