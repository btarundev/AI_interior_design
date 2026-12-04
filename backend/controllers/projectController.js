const { validateRoom, validateDesign } = require("../utils/validation");
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function validateId(req, res, next) {
  if (!UUID_PATTERN.test(req.params.id)) return res.status(400).json({ error: "Project ID must be a valid UUID." });
  next();
}

async function list(req, res, next) {
  try {
    const { data, error } = await req.supabase.from("design_projects")
      .select("*, design_results(id, recommendations, created_at)")
      .eq("user_id", req.user.id)
      .order("updated_at", { ascending: false })
      .order("created_at", { ascending: false, referencedTable: "design_results" });
    if (error) throw error;
    res.json({ projects: data });
  } catch (error) { next(error); }
}

async function get(req, res, next) {
  try {
    const { data, error } = await req.supabase.from("design_projects")
      .select("*, design_results(id, recommendations, created_at)")
      .eq("id", req.params.id)
      .eq("user_id", req.user.id)
      .order("created_at", { ascending: false, referencedTable: "design_results" })
      .maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ error: "Project not found." });
    res.json({ project: data });
  } catch (error) { next(error); }
}

async function create(req, res, next) {
  const errors = validateRoom(req.body);
  if (errors.length) return res.status(400).json({ error: errors.join(" ") });
  if (!validateDesign(req.body.design)) return res.status(400).json({ error: "A valid, generated design is required to save this project." });
  try {
    const projectInput = toProject(req.body, req.user.id);
    const { data: project, error: projectError } = await req.supabase.from("design_projects").insert(projectInput).select().single();
    if (projectError) throw projectError;
    const { error: resultError } = await req.supabase.from("design_results").insert({
      project_id: project.id, recommendations: req.body.design
    });
    if (resultError) {
      const { error: cleanupError } = await req.supabase.from("design_projects").delete().eq("id", project.id).eq("user_id", req.user.id);
      if (cleanupError) console.error("Could not clean up project after result insert failure:", cleanupError.message);
      throw resultError;
    }
    const { data, error } = await req.supabase.from("design_projects").select("*, design_results(id, recommendations, created_at)")
      .eq("id", project.id).order("created_at", { ascending: false, referencedTable: "design_results" }).single();
    if (error) throw error;
    res.status(201).json({ project: data });
  } catch (error) { next(error); }
}

async function update(req, res, next) {
  const errors = validateRoom(req.body);
  if (errors.length) return res.status(400).json({ error: errors.join(" ") });
  if (req.body.design !== undefined && !validateDesign(req.body.design)) return res.status(400).json({ error: "The updated design is not valid." });
  try {
    const { data: existing, error: lookupError } = await req.supabase.from("design_projects").select("id")
      .eq("id", req.params.id).eq("user_id", req.user.id).maybeSingle();
    if (lookupError) throw lookupError;
    if (!existing) return res.status(404).json({ error: "Project not found." });
    const { error: updateError } = await req.supabase.from("design_projects").update(toProject(req.body, req.user.id))
      .eq("id", req.params.id).eq("user_id", req.user.id);
    if (updateError) throw updateError;
    if (req.body.design !== undefined) {
      const { error: resultError } = await req.supabase.from("design_results")
        .insert({ project_id: req.params.id, recommendations: req.body.design });
      if (resultError) throw resultError;
    }
    const { data, error } = await req.supabase.from("design_projects").select("*, design_results(id, recommendations, created_at)")
      .eq("id", req.params.id).eq("user_id", req.user.id)
      .order("created_at", { ascending: false, referencedTable: "design_results" }).single();
    if (error) throw error;
    if (!data) return res.status(404).json({ error: "Project not found." });
    res.json({ project: data });
  } catch (error) { next(error); }
}

async function remove(req, res, next) {
  try {
    const { data, error } = await req.supabase.from("design_projects").delete()
      .eq("id", req.params.id).eq("user_id", req.user.id).select("id").maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ error: "Project not found." });
    res.status(204).end();
  } catch (error) { next(error); }
}

function toProject(input, userId) {
  return {
    user_id: userId, name: input.name.trim(), room_type: input.roomType,
    room_length: input.length, room_width: input.width, measurement_unit: input.unit,
    style: input.style.trim(), palette: input.palette.trim(), budget: input.budget,
    requirements: (input.requirements || "").trim()
  };
}

module.exports = { list, get, create, update, remove, validateId };
