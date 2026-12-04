document.addEventListener("DOMContentLoaded", async () => {
  const session = await window.requireAuth();
  if (!session) return;
  document.querySelector("#welcome").textContent = `Welcome back, ${session.user.user_metadata?.full_name || session.user.email.split("@")[0]}`;
  const list = document.querySelector("#recent-projects");
  try {
    const { projects } = await window.apiRequest("/api/projects");
    document.querySelector("#project-count").textContent = projects.length;
    const saved = projects.map(project => ({ ...project, result: project.design_results?.[0] }));
    const costs = saved.map(project => project.result?.recommendations?.totalEstimatedCost || 0);
    document.querySelector("#budget-summary").textContent = costs.length
      ? `₹${costs.reduce((sum, cost) => sum + cost, 0).toLocaleString("en-IN")} estimated across saved designs`
      : "Save your first design to see your budget overview.";
    if (!saved.length) {
      list.innerHTML = '<div class="empty-state"><span class="empty-icon">✳</span><h3>Your next room starts here</h3><p>Create a design and let your space tell a new story.</p><a class="button button-dark" href="design.html">Create a design</a></div>';
      return;
    }
    list.innerHTML = saved.slice(0, 4).map(project => `
      <a class="project-row" href="results.html?id=${encodeURIComponent(project.id)}">
        <span class="project-thumb">${roomIcon(project.room_type)}</span>
        <span class="project-copy"><strong>${escapeHtml(project.name)}</strong><small>${escapeHtml(project.room_type)} · ${escapeHtml(project.style || "Style pending")}</small></span>
        <span class="project-cost">${project.result ? `₹${Number(project.result.recommendations.totalEstimatedCost).toLocaleString("en-IN")}` : "No estimate"}</span>
        <span class="arrow">↗</span>
      </a>`).join("");
  } catch (error) {
    window.showMessage(document.querySelector("#dashboard-error"), error.message);
  }
});
function roomIcon(room) { return ({ bedroom: "▱", "living room": "⌂", kitchen: "◇", bathroom: "◌", "dining room": "⌑", office: "▤" })[room] || "⌂"; }
function escapeHtml(text) { return String(text).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]); }
