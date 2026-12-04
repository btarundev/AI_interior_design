(() => {
  const config = window.APP_CONFIG || {};
  const configured = config.supabaseUrl && !config.supabaseUrl.includes("YOUR_PROJECT_ID") &&
    config.supabaseAnonKey && !config.supabaseAnonKey.includes("YOUR_SUPABASE");
  window.supabaseClient = configured
    ? window.supabase.createClient(config.supabaseUrl, config.supabaseAnonKey)
    : null;
  window.apiRequest = async (path, options = {}) => {
    const session = window.supabaseClient
      ? (await window.supabaseClient.auth.getSession()).data.session
      : null;
    const response = await fetch(`${config.apiBaseUrl || "http://localhost:3000"}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(session ? { Authorization: `Bearer ${session.access_token}` } : {}),
        ...(options.headers || {})
      }
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(body.error || `Request failed (${response.status})`);
    return body;
  };
})();
