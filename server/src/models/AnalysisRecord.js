
import mongoose from 'mongoose';

const analysisSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },

    scholarshipName: {
      type: String,
      default: 'Scholarship'
    },

    academicYear: {
      type: String,
      default: ''
    },

    mode: {
      type: String,
      default: 'local_rule_extraction'
    },

    result: {
      type: mongoose.Schema.Types.Mixed,
      required: true
    }
  },
  {
    timestamps: true,
    collection: 'analysisrecords'
  }
);

analysisSchema.index({ userId: 1, createdAt: -1 });

const AnalysisRecord =
  mongoose.models.AnalysisRecord ||
  mongoose.model('AnalysisRecord', analysisSchema);

export default AnalysisRecord;
