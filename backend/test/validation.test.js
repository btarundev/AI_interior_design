const test = require("node:test");
const assert = require("node:assert/strict");
const { validateRoom, validateDesign } = require("../utils/validation");
const { generateDesign } = require("../services/geminiService");

const room = {
  name: "Reading corner", roomType: "bedroom", length: 4, width: 3.5,
  unit: "m", style: "Warm natural", palette: "Oat and olive", budget: 250000,
  requirements: "Space for books"
};
const design = {
  description: "A calm room with natural texture.", style: "Warm natural", colorPalette: ["Oat", "Olive"],
  furniture: [{ name: "Bed frame", description: "Solid wood", estimatedCost: 50000 }],
  materials: [{ name: "Oak floor", description: "Engineered timber flooring", estimatedCost: 40000 }],
  lighting: [{ name: "Pendant", description: "Warm ambient light", estimatedCost: 10000 }],
  decor: [{ name: "Linen cushions", description: "Soft finishing layers", estimatedCost: 5000 }],
  expenses: [
    { name: "Bed frame", category: "furniture", cost: 50000 },
    { name: "Oak floor", category: "flooring", cost: 40000 },
    { name: "Pendant", category: "lighting", cost: 10000 },
    { name: "Linen cushions", category: "decoration", cost: 5000 }
  ],
  totalEstimatedCost: 105000
};

test("accepts valid room details and structured design", () => {
  assert.deepEqual(validateRoom(room), []);
  assert.equal(validateDesign(design), true);
});

test("rejects invalid dimensions, unsupported room types and unsafe budgets", () => {
  assert.ok(validateRoom({ ...room, length: 0 }).some(error => error.includes("length")));
  assert.ok(validateRoom({ ...room, roomType: "attic" }).some(error => error.includes("room type")));
  assert.ok(validateRoom({ ...room, budget: 1000.5 }).some(error => error.includes("Budget")));
});

test("rejects mismatched estimate totals and malformed AI item costs", () => {
  assert.equal(validateDesign({ ...design, totalEstimatedCost: 1 }), false);
  assert.equal(validateDesign({
    ...design, furniture: [{ ...design.furniture[0], estimatedCost: "cheap" }]
  }), false);
});

test("returns a setup error instead of pretending generation succeeded without a Gemini key", async () => {
  const previousKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  try {
    await assert.rejects(generateDesign(room), error =>
      error.status === 503 && error.message.includes("GEMINI_API_KEY")
    );
  } finally {
    if (previousKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = previousKey;
  }
});
