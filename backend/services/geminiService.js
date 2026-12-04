const { GoogleGenerativeAI } = require("@google/generative-ai");
const { validateDesign } = require("../utils/validation");

async function generateDesign(room) {
  if (!process.env.GEMINI_API_KEY) {
    const error = new Error("AI design generation is not configured yet. Add GEMINI_API_KEY to backend/.env and restart the server.");
    error.status = 503;
    throw error;
  }
  const model = new GoogleGenerativeAI(process.env.GEMINI_API_KEY).getGenerativeModel({
    model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
    generationConfig: { responseMimeType: "application/json", temperature: 0.7 }
  });
  const prompt = `Act as a thoughtful interior design assistant. Provide a practical, cohesive concept for this room:
Project: ${room.name}
Room type: ${room.roomType}
Dimensions: ${room.length} x ${room.width} ${room.unit} (area approximately ${(room.length * room.width).toFixed(1)} square ${room.unit})
Preferred style: ${room.style}
Preferred palette: ${room.palette}
Maximum planning budget in INR: ${room.budget}
Requirements: ${room.requirements || "None provided"}

Return ONLY JSON with this exact schema:
{
 "description":"string, 2-4 useful sentences",
 "style":"string",
 "colorPalette":["3 to 5 evocative names or CSS color hex values"],
 "furniture":[{"name":"string","description":"string","estimatedCost":integer}],
 "materials":[{"name":"string","description":"include flooring/material recommendation","estimatedCost":integer}],
 "lighting":[{"name":"string","description":"string","estimatedCost":integer}],
 "decor":[{"name":"string","description":"string","estimatedCost":integer}],
 "expenses":[{"name":"string","category":"furniture|painting|flooring|lighting|decoration|other","cost":integer,"notes":"short estimate note"}],
 "totalEstimatedCost":integer
}
Costs are rough indicative planning estimates only, not current market data or vendor quotes. Provide reasonable ranges represented as rounded estimates in INR; do not imply price certainty. Keep the sum of expenses equal to totalEstimatedCost, include categories for furniture, painting, flooring, lighting, decoration and other where relevant, and keep the total mindful of the stated budget. Keep all item costs non-negative integers. Limit furniture to 2-5 items, materials to 1-3, lighting to 1-3, decor to 1-3 and expenses to 15.`;
  let response;
  try {
    response = await model.generateContent(prompt);
  } catch (cause) {
    const error = new Error("Gemini could not generate a design right now. Check your API key, model access and network connection.");
    error.status = 502;
    error.cause = cause;
    throw error;
  }
  let design;
  try {
    design = JSON.parse(response.response.text());
  } catch (cause) {
    const error = new Error("Gemini returned an unreadable design. Please try generating again.");
    error.status = 502;
    error.cause = cause;
    throw error;
  }
  if (!validateDesign(design)) {
    const error = new Error("Gemini returned a design that did not match the required format. Please try again.");
    error.status = 502;
    throw error;
  }
  return design;
}

module.exports = { generateDesign };
