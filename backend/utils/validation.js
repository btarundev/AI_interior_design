const ROOM_TYPES = ["bedroom", "living room", "kitchen", "bathroom", "dining room", "office"];
const CATEGORIES = ["furniture", "painting", "flooring", "lighting", "decoration", "other"];
const text = (value, max) => typeof value === "string" && value.trim().length > 0 && value.trim().length <= max;

function validateRoom(body) {
  const errors = [];
  if (!body || typeof body !== "object" || Array.isArray(body)) return ["Request body must be a JSON object."];
  if (!text(body.name, 100)) errors.push("Project name is required and must be 100 characters or fewer.");
  if (!ROOM_TYPES.includes(body.roomType)) errors.push("Choose a supported room type.");
  for (const key of ["length", "width"]) {
    if (!Number.isFinite(body[key]) || body[key] < 1 || body[key] > 100) errors.push(`Room ${key} must be between 1 and 100.`);
  }
  if (!["m", "ft"].includes(body.unit)) errors.push("Measurement unit must be m or ft.");
  if (!text(body.style, 80)) errors.push("Preferred style is required.");
  if (!text(body.palette, 160)) errors.push("Preferred palette is required.");
  if (!Number.isSafeInteger(body.budget) || body.budget < 1000 || body.budget > 100000000) errors.push("Budget must be between ₹1,000 and ₹100,000,000.");
  if (body.requirements !== undefined && (typeof body.requirements !== "string" || body.requirements.length > 1000)) errors.push("Additional requirements must be 1,000 characters or fewer.");
  return errors;
}

function validateDesign(design) {
  if (!design || typeof design !== "object" || Array.isArray(design)) return false;
  if (!text(design.description, 4000) || !text(design.style, 100)) return false;
  if (!Array.isArray(design.colorPalette) || design.colorPalette.length < 1 || design.colorPalette.length > 8 || !design.colorPalette.every(value => text(value, 40))) return false;
  for (const key of ["furniture", "materials", "lighting", "decor"]) {
    if (!Array.isArray(design[key]) || design[key].length > 12 || !design[key].every(item =>
      item && text(item.name, 100) && text(item.description, 500) && Number.isSafeInteger(item.estimatedCost) && item.estimatedCost >= 0
    )) return false;
  }
  if (!Array.isArray(design.expenses) || design.expenses.length > 60 || !design.expenses.every(item =>
    item && text(item.name, 120) && CATEGORIES.includes(item.category) && Number.isSafeInteger(item.cost) && item.cost >= 0 &&
    (item.notes === undefined || (typeof item.notes === "string" && item.notes.length <= 300))
  )) return false;
  const total = design.expenses.reduce((sum, item) => sum + item.cost, 0);
  return Number.isSafeInteger(design.totalEstimatedCost) && design.totalEstimatedCost === total;
}

module.exports = { ROOM_TYPES, CATEGORIES, validateRoom, validateDesign, text };
