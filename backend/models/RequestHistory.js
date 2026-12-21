import mongoose from 'mongoose';

const requestHistorySchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Owner is required'],
      index: true,
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      default: null,
      index: true,
    },
    savedRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SavedRequest',
      default: null,
    },
    savedRequestName: {
      type: String,
      default: '',
      trim: true,
      maxlength: 100,
    },
    method: {
      type: String,
      enum: ['GET', 'POST', 'PUT', 'DELETE'],
      required: true,
    },
    url: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2048,
    },
    status: {
      type: Number,
      default: null,
    },
    statusText: {
      type: String,
      default: '',
    },
    isSuccess: {
      type: Boolean,
      default: false,
    },
    errorType: {
      type: String,
      default: null,
    },
    errorMessage: {
      type: String,
      default: '',
      maxlength: 500,
    },
    durationMs: {
      type: Number,
      default: 0,
    },
    sizeBytes: {
      type: Number,
      default: 0,
    },
    isJson: {
      type: Boolean,
      default: false,
    },
    responseExcerpt: {
      type: String,
      default: '',
      maxlength: 1000,
    },
    bodyOmittedForPrivacy: {
      type: Boolean,
      default: false,
    },
    schemaValidation: {
      checked: { type: Boolean, default: false },
      valid: { type: Boolean, default: null },
      summary: { type: String, default: '', maxlength: 500 },
      errors: { type: [String], default: [] },
    },
    executedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

requestHistorySchema.set('toJSON', {
  transform(_doc, ret) {
    ret.id = ret._id.toString();
    ret.owner = ret.owner ? ret.owner.toString() : ret.owner;
    if (ret.project && typeof ret.project === 'object' && ret.project._id) {
      ret.project = {
        id: ret.project._id.toString(),
        name: ret.project.name,
      };
    } else if (ret.project) {
      ret.project = ret.project.toString();
    }
    if (ret.savedRequest) {
      ret.savedRequest = ret.savedRequest.toString();
    }
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

const RequestHistory = mongoose.model('RequestHistory', requestHistorySchema);

export default RequestHistory;
