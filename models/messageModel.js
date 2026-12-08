const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  room: { type: String, required: true }, 
  userId: { type: Number, required: true },
  userName: { type: String, required: true }, 
  role: { type: String, enum: ['user', 'admin'], required: true },
  text: { type: String, required: true },
  readBy: { type: [Number], default: [], select: false },
  createdAt: { type: Date, default: Date.now }
});

messageSchema.index({ room: 1, _id: -1 });

module.exports = mongoose.model('Message', messageSchema);