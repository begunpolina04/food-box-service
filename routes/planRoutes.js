const express = require("express");
const router = express.Router();
const planController = require("../controllers/planController");

const auth = require("../middleware/auth");
const isAdmin = require("../middleware/isAdmin");

router.get("/", planController.getAllPlans);
const planBody = express.json({ limit: "3mb" });

router.get("/:id/photo", planController.getPlanPhoto);
router.get("/:id", planController.getPlanById);
router.post("/", auth, isAdmin, planBody, planController.createPlan);
router.put("/:id", auth, isAdmin, planBody, planController.updatePlan);
router.delete("/:id", auth, isAdmin, planController.deletePlan);

module.exports = router;
