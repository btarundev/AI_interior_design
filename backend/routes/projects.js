const express = require("express");
const { list, get, create, update, remove, validateId } = require("../controllers/projectController");
const { authenticate } = require("../middleware/authMiddleware");
const router = express.Router();

router.use(authenticate);
router.route("/").get(list).post(create);
router.route("/:id").all(validateId).get(get).put(update).delete(remove);

module.exports = router;
