const mongoose = require('mongoose');

// One row per phone. The token belongs to whoever signed in on it last.
const PushTokenSchema = new mongoose.Schema({
  token: { type: String, required: true, unique: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  platform: { type: String, enum: ['ios', 'android', 'web'], default: 'android' },
  deviceName: { type: String, maxlength: 100 }
}, { timestamps: true });

module.exports = mongoose.model('PushToken', PushTokenSchema);
