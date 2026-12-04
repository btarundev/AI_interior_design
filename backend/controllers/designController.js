const { validateRoom } = require("../utils/validation");
const { generateDesign } = require("../services/geminiService");
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function generate(req, res, next) {
  const errors = validateRoom(req.body);
  if (errors.length) return res.status(400).json({ error: errors.join(" ") });
  try {
    const design = await generateDesign(req.body);
    res.json({ design });
  } catch (error) {
    next(error);
  }
}

async function getDesign(req, res, next) {
  if (!UUID_PATTERN.test(req.params.projectId)) return res.status(400).json({ error: "Project ID must be a valid UUID." });
  try {
    const { data, error } = await req.supabase.from("design_results")
      .select("*, design_projects!inner(id, name, user_id)")
      .eq("project_id", req.params.projectId)
      .eq("design_projects.user_id", req.user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ error: "Design not found." });
    res.json({ design: data });
  } catch (error) { next(error); }
}

module.exports = { generate, getDesign };
