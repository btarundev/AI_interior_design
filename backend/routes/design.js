const express = require("express");
const { generate, getDesign } = require("../controllers/designController");
const { authenticate } = require("../middleware/authMiddleware");
const router = express.Router();

router.post("/generate", authenticate, generate);
router.get("/:projectId", authenticate, getDesign);

module.exports = router;
