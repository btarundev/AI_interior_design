(() => {
  const client = window.supabaseClient;
  window.requireAuth = async () => {
    if (!client) {
      location.href = "login.html?setup=supabase";
      return null;
    }
    const { data: { session } } = await client.auth.getSession();
    if (!session) {
      location.href = "login.html";
      return null;
    }
    return session;
  };
  window.logout = async () => {
    if (client) await client.auth.signOut();
    location.href = "index.html";
  };
  window.showMessage = (element, message, type = "error") => {
    element.textContent = message;
    element.className = `notice ${type}`;
    element.hidden = false;
  };
  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll("[data-logout]").forEach(button => button.addEventListener("click", window.logout));
    document.querySelectorAll("[data-user-email]").forEach(async element => {
      if (!client) return;
      const { data: { session } } = await client.auth.getSession();
      if (session) element.textContent = session.user.email;
    });
  });
})();
