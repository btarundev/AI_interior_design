const { getUserClient } = require("../config/supabase");

async function authenticate(req, res, next) {
  const match = /^Bearer\s+(.+)$/i.exec(req.get("authorization") || "");
  if (!match) return res.status(401).json({ error: "Sign in to continue." });
  try {
    const client = getUserClient(match[1]);
    const { data, error } = await client.auth.getUser(match[1]);
    if (error || !data.user) return res.status(401).json({ error: "Your session is invalid or has expired. Please sign in again." });
    req.user = data.user;
    req.accessToken = match[1];
    req.supabase = client;
    next();
  } catch (error) {
    next(error);
  }
}

module.exports = { authenticate };
