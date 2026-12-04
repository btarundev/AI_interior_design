document.addEventListener("DOMContentLoaded", async () => {
  const session = await window.requireAuth();
  if (!session) return;
  const params = new URLSearchParams(location.search);
  let project, design;
  try {
    if (params.get("preview")) {
      const latest = JSON.parse(sessionStorage.getItem("latestDesign") || "null");
      if (!latest) throw new Error("Your design preview has expired. Generate a new design to continue.");
      project = latest.project;
      design = latest.design;
    } else {
      const id = params.get("id");
      if (!id) throw new Error("Open a saved project from My projects, or generate a new design.");
      const { project: saved } = await window.apiRequest(`/api/projects/${encodeURIComponent(id)}`);
      project = saved;
      design = saved.design_results?.[0]?.recommendations;
      if (!design) throw new Error("This project does not have a saved design yet.");
    }
    renderDesign(project, design);
    document.querySelector("#save-design").hidden = !params.get("preview");
    const editButton = document.querySelector("#edit-project");
    editButton.hidden = Boolean(params.get("preview"));
    editButton.addEventListener("click", () => {
      const form = document.querySelector("#edit-project-form");
      form.hidden = !form.hidden;
      if (!form.hidden) {
        const values = {
          name: project.name, roomType: project.room_type, length: project.room_length,
          width: project.room_width, unit: project.measurement_unit, style: project.style,
          palette: project.palette, budget: project.budget, requirements: project.requirements || ""
        };
        Object.entries(values).forEach(([key, value]) => { form.elements[key].value = value; });
      }
    });
    document.querySelector("#cancel-edit").addEventListener("click", () => { document.querySelector("#edit-project-form").hidden = true; });
    document.querySelector("#edit-project-form").addEventListener("submit", async event => {
      event.preventDefault();
      const form = event.currentTarget;
      const button = form.querySelector('button[type="submit"]');
      const values = Object.fromEntries(new FormData(form).entries());
      values.length = Number(values.length);
      values.width = Number(values.width);
      values.budget = Number(values.budget);
      button.disabled = true;
      try {
        await window.apiRequest(`/api/projects/${encodeURIComponent(project.id)}`, { method: "PUT", body: JSON.stringify({ ...values, design }) });
        location.reload();
      } catch (error) {
        window.showMessage(document.querySelector("#results-error"), error.message);
        button.disabled = false;
      }
    });
    document.querySelector("#save-costs").addEventListener("click", async event => {
      const button = event.currentTarget;
      button.disabled = true;
      try {
        const changedDesign = editedDesign(design);
        const values = {
          name: project.name, roomType: project.room_type, length: Number(project.room_length),
          width: Number(project.room_width), unit: project.measurement_unit, style: project.style,
          palette: project.palette, budget: Number(project.budget), requirements: project.requirements || "",
          design: changedDesign
        };
        await window.apiRequest(`/api/projects/${encodeURIComponent(project.id)}`, { method: "PUT", body: JSON.stringify(values) });
        location.reload();
      } catch (error) {
        window.showMessage(document.querySelector("#results-error"), error.message);
        button.disabled = false;
      }
    });
    document.querySelectorAll(".expense-cost-input").forEach(input => input.addEventListener("input", () => {
      document.querySelector("#save-costs").hidden = Boolean(params.get("preview"));
    }));
    document.querySelector("#save-design").addEventListener("click", async event => {
      const button = event.currentTarget;
      button.disabled = true;
      try {
        const { project: saved } = await window.apiRequest("/api/projects", {
          method: "POST",
          body: JSON.stringify({ ...project, design })
        });
        sessionStorage.removeItem("latestDesign");
        location.href = `results.html?id=${encodeURIComponent(saved.id)}`;
      } catch (error) {
        window.showMessage(document.querySelector("#results-error"), error.message);
        button.disabled = false;
      }
    });
    if (!params.get("preview")) document.querySelector("#delete-design").hidden = false;
    document.querySelector("#delete-design").addEventListener("click", async () => {
      if (!confirm("Delete this saved design? This cannot be undone.")) return;
      try {
        await window.apiRequest(`/api/projects/${encodeURIComponent(params.get("id"))}`, { method: "DELETE" });
        location.href = "projects.html";
      } catch (error) { window.showMessage(document.querySelector("#results-error"), error.message); }
    });
  } catch (error) {
    window.showMessage(document.querySelector("#results-error"), error.message);
  }
});
function renderDesign(project, design) {
  document.querySelector("#result-title").textContent = project.name;
  document.querySelector("#result-subtitle").textContent = `${project.room_type} · ${project.style || design.style} · ${project.length || project.room_length} × ${project.width || project.room_width} ${project.unit || project.measurement_unit || "m"}`;
  document.querySelector("#design-description").textContent = design.description;
  document.querySelector("#design-style").textContent = design.style;
  document.querySelector("#total-cost").textContent = `₹${Number(design.totalEstimatedCost).toLocaleString("en-IN")}`;
  document.querySelector("#budget-status").textContent = Number(design.totalEstimatedCost) <= Number(project.budget) ? `Within your ₹${Number(project.budget).toLocaleString("en-IN")} budget` : `₹${(Number(design.totalEstimatedCost) - Number(project.budget)).toLocaleString("en-IN")} over budget`;
  document.querySelector("#palette").innerHTML = design.colorPalette.map(color => `<span class="swatch" style="--swatch:${safeColor(color)}" title="${escapeHtml(color)}"><i></i>${escapeHtml(color)}</span>`).join("");
  const groups = [
    ["Furniture", design.furniture, "furniture"], ["Materials & flooring", design.materials, "materials"],
    ["Lighting", design.lighting, "lighting"], ["Finishing touches", design.decor, "decoration"]
  ];
  document.querySelector("#recommendation-grid").innerHTML = groups.map(([title, items]) => `<section class="recommendation-card"><div class="card-eyebrow">${title}</div>${items.map(item => `<div class="recommendation-item"><div><strong>${escapeHtml(item.name)}</strong><p>${escapeHtml(item.description)}</p></div><span class="recommendation-cost">₹${Number(item.estimatedCost).toLocaleString("en-IN")} est.</span></div>`).join("")}</section>`).join("");
  document.querySelector("#expense-list").innerHTML = design.expenses.map((item, index) => `<label class="expense-line"><span>${escapeHtml(item.name)}<small>${escapeHtml(item.category)} · indicative</small></span><span class="expense-edit">₹<input class="expense-cost-input" type="number" min="0" max="100000000" step="100" value="${Number(item.cost)}" data-index="${index}" data-category="${item.category}" aria-label="Estimated INR cost for ${escapeHtml(item.name)}"></span></label>`).join("");
  document.querySelectorAll(".expense-cost-input").forEach(input => input.addEventListener("input", updateBudget));
  document.querySelector(".result-total").dataset.budget = project.budget || "";
  document.querySelector("#save-costs").hidden = !project.id;
  updateBudget();
}
function updateBudget() {
  const items = [...document.querySelectorAll(".expense-cost-input")];
  const total = items.reduce((sum, input) => sum + Math.max(0, Number(input.value) || 0), 0);
  document.querySelector("#live-total").textContent = `₹${total.toLocaleString("en-IN")}`;
  const project = JSON.parse(sessionStorage.getItem("latestDesign") || "null")?.project;
  const budget = Number(project?.budget || document.querySelector(".result-total")?.dataset.budget || 0);
  document.querySelector("#total-cost").textContent = `₹${total.toLocaleString("en-IN")}`;
  document.querySelector("#budget-status").textContent = budget
    ? `${total <= budget ? "Within your" : "Over your"} ₹${budget.toLocaleString("en-IN")} budget`
    : "Editable indicative estimate";
  document.querySelector("#remaining-budget").textContent = budget ? `${total <= budget ? "Remaining" : "Over budget"}: ₹${Math.abs(budget - total).toLocaleString("en-IN")}` : "Editable indicative estimate";
  const categories = ["furniture", "painting", "flooring", "lighting", "decoration", "other"];
  const chart = document.querySelector("#budget-chart");
  chart.innerHTML = categories.map(category => {
    const value = items.filter(input => input.dataset.category === category)
      .reduce((sum, input) => sum + (Number(input.value) || 0), 0);
    return `<div class="budget-bar-row"><span>${category}</span><div class="budget-track"><i style="width:${total ? Math.round(value / total * 100) : 0}%"></i></div><strong>₹${value.toLocaleString("en-IN")}</strong></div>`;
  }).join("");
}
function editedDesign(original) {
  const next = structuredClone(original);
  for (const input of document.querySelectorAll(".expense-cost-input")) {
    const expense = next.expenses[Number(input.dataset.index)];
    if (!expense) continue;
    expense.cost = Math.round(Number(input.value) || 0);
    for (const group of ["furniture", "materials", "lighting", "decor"]) {
      const recommendation = next[group].find(item => item.name === expense.name);
      if (recommendation) recommendation.estimatedCost = expense.cost;
    }
  }
  next.totalEstimatedCost = next.expenses.reduce((total, item) => total + item.cost, 0);
  return next;
}
function safeColor(value) { const color = String(value).trim(); return /^(#[0-9a-f]{3,8}|[a-z]{3,20})$/i.test(color) ? color : "#d9c9b5"; }
function escapeHtml(text) { return String(text).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]); }
