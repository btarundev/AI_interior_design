require("dotenv").config();
const express = require("express");
const cors = require("cors");
const designRoutes = require("./routes/design");
const projectRoutes = require("./routes/projects");

const app = express();
const port = Number(process.env.PORT) || 3000;
const allowedOrigins = (process.env.FRONTEND_ORIGIN || "http://localhost:5500,http://127.0.0.1:5500")
  .split(",").map(origin => origin.trim()).filter(Boolean);

app.disable("x-powered-by");
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error("This website origin is not allowed by the API CORS policy."));
  }
}));
app.use(express.json({ limit: "64kb" }));
app.get("/api/health", (_req, res) => res.json({ status: "ok", service: "form-and-field-api" }));
app.use("/api/design", designRoutes);
app.use("/api/projects", projectRoutes);
app.use((req, res) => res.status(404).json({ error: `Route not found: ${req.method} ${req.path}` }));
app.use((error, _req, res, _next) => {
  const status = Number.isInteger(error.status) ? error.status : 500;
  if (status >= 500) console.error(error.message, error.cause ? `(${error.cause.message})` : "");
  res.status(status).json({ error: status === 500 ? "The server could not complete this request. Check the backend configuration and logs." : error.message });
});

app.listen(port, () => console.log(`Form & Field API listening at http://localhost:${port}`));
