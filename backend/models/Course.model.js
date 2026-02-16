import mongoose from 'mongoose';
const courseSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, default: '' },
  thumbnail: String,
  duration: { type: Number, default: 0 },
  level: { type: String, enum: ['Débutant', 'Intermédiaire', 'Avancé'], default: 'Débutant' },
  instructor: String,
  price: { type: Number, default: 0 },
  isPublished: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
}, { timestamps: true });
export default mongoose.model('Course', courseSchema);