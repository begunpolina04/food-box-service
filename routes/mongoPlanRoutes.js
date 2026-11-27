const express = require('express');
const router = express.Router();
const planController = require('../controllers/mongoPlanController');

router.get('/', planController.getAllPlans);
router.get('/:id', planController.getPlanById);
router.post('/', planController.createPlan);
router.put('/:id', planController.updatePlan);
router.delete('/:id', planController.deletePlan);

router.post('/:id/reviews', planController.addReview);
router.delete('/:id/reviews/:reviewId', planController.deleteReview);

module.exports = router;