const mongoose = require('mongoose');

const planSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  pricePerWeek: { type: Number, required: true },
  mealsPerWeek: { type: Number, required: true },
  persons: { type: Number, required: true },
  isActive: { type: Boolean, default: true },
  tags: [String], // Массив строк (теги)
  reviews: [{ 
    userName: String, 
    rating: Number, 
    comment: String 
  }], 
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Plan', planSchema);