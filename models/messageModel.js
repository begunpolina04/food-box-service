const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  room: { type: String, required: true }, // например, "plan-1"
  userId: { type: Number, required: true }, // ID из PostgreSQL
  userName: { type: String, required: true }, // email пользователя
  role: { type: String, enum: ['user', 'admin'], required: true },
  text: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Message', messageSchema);