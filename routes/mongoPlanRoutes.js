const express = require('express');
const router = express.Router();
const planController = require('../controllers/mongoPlanController');

const auth = require("../middleware/auth");
const isAdmin = require("../middleware/isAdmin");

router.get('/', planController.getAllPlans);
router.get('/:id', planController.getPlanById);
router.post('/', auth, isAdmin, planController.createPlan);
router.put('/:id', auth, isAdmin, planController.updatePlan);
router.delete('/:id', auth, isAdmin, planController.deletePlan);

router.post('/:id/reviews', auth, isAdmin, planController.addReview);
router.delete('/:id/reviews/:reviewId', auth, isAdmin, planController.deleteReview);

module.exports = router;