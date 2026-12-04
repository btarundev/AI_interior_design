document.addEventListener("DOMContentLoaded", async () => {
  const session = await window.requireAuth();
  if (!session) return;
  const form = document.querySelector("#design-form");
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const button = form.querySelector('button[type="submit"]');
    const notice = document.querySelector("#design-error");
    notice.hidden = true;
    const payload = Object.fromEntries(new FormData(form).entries());
    payload.length = Number(payload.length);
    payload.width = Number(payload.width);
    payload.budget = Number(payload.budget);
    button.disabled = true;
    button.innerHTML = '<span class="spinner"></span> Dreaming up your room…';
    try {
      const { design } = await window.apiRequest("/api/design/generate", { method: "POST", body: JSON.stringify(payload) });
      sessionStorage.setItem("latestDesign", JSON.stringify({ project: payload, design }));
      location.href = "results.html?preview=1";
    } catch (error) {
      window.showMessage(notice, error.message);
    } finally {
      button.disabled = false;
      button.textContent = "Generate my design";
    }
  });
});
