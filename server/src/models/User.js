import mongoose from 'mongoose';

const profileSchema = new mongoose.Schema({
  state: { type: String, default: 'Not provided' },
  institution: { type: String, default: '' },
  degree: { type: String, default: '' },
  course: { type: String, default: 'Not provided' },
  year: { type: String, default: 'Not provided' },
  income: Number,
  marks: Number,
  applicationType: {
    type: String,
    enum: ['Fresh applicant', 'Renewal applicant'],
    default: 'Fresh applicant'
  },
  category: { type: String, default: '' }
}, { _id: false });

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  passwordHash: {
    type: String,
    required: true,
    select: false
  },
  profile: {
    type: profileSchema,
    default: () => ({})
  }
}, { timestamps: true });

export default mongoose.models.User ||
  mongoose.model('User', userSchema);