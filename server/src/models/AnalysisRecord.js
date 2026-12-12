import mongoose from 'mongoose';


const analysisSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  scholarshipName: String,
  academicYear: String,
  mode: String,
  result: mongoose.Schema.Types.Mixed
}, { timestamps: true });

analysisSchema.index({ userId: 1, createdAt: -1 });

export default mongoose.models.AnalysisRecord ||
  mongoose.model('AnalysisRecord', analysisSchema);