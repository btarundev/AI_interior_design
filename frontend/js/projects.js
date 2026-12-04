document.addEventListener("DOMContentLoaded", async () => {
  if (!await window.requireAuth()) return;
  const container = document.querySelector("#projects-list");
  const notice = document.querySelector("#projects-error");
  try {
    const { projects } = await window.apiRequest("/api/projects");
    if (!projects.length) {
      container.innerHTML = '<div class="empty-state"><span class="empty-icon">✳</span><h3>A fresh start looks good on you</h3><p>Your saved room concepts will find a home here.</p><a class="button button-dark" href="design.html">Create a design</a></div>';
      return;
    }
    container.innerHTML = projects.map(project => {
      const result = project.design_results?.[0]?.recommendations;
      const history = (project.design_results || []).map(entry => `<div class="history-entry"><span>${new Date(entry.created_at).toLocaleDateString()}</span><strong>₹${Number(entry.recommendations.totalEstimatedCost).toLocaleString("en-IN")}</strong></div>`).join("");
      return `<article class="saved-card"><a class="saved-card-link" href="results.html?id=${encodeURIComponent(project.id)}"><span class="saved-icon">${roomIcon(project.room_type)}</span><div><h3>${escapeHtml(project.name)}</h3><p>${escapeHtml(project.room_type)} · ${escapeHtml(project.style || "Personal concept")}</p><small>${new Date(project.created_at).toLocaleDateString()}</small></div><strong>${result ? `₹${Number(result.totalEstimatedCost).toLocaleString("en-IN")}` : "Estimate pending"}</strong></a>${history ? `<div class="budget-history"><span>Estimate history</span>${history}</div>` : ""}<button class="text-button delete-project" data-id="${escapeHtml(project.id)}" aria-label="Delete ${escapeHtml(project.name)}">Delete</button></article>`;
    }).join("");
    container.querySelectorAll(".delete-project").forEach(button => button.addEventListener("click", async () => {
      if (!confirm("Delete this saved project?")) return;
      button.disabled = true;
      try {
        await window.apiRequest(`/api/projects/${encodeURIComponent(button.dataset.id)}`, { method: "DELETE" });
        button.closest(".saved-card").remove();
        if (!container.querySelector(".saved-card")) location.reload();
      } catch (error) { window.showMessage(notice, error.message); button.disabled = false; }
    }));
  } catch (error) { window.showMessage(notice, error.message); }
});
function roomIcon(room) { return ({ bedroom: "▱", "living room": "⌂", kitchen: "◇", bathroom: "◌", "dining room": "⌑", office: "▤" })[room] || "⌂"; }
function escapeHtml(text) { return String(text).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]); }
