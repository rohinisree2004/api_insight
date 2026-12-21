import mongoose from 'mongoose';

export const MIN_INTERVAL_MINUTES = 1;
export const MAX_INTERVAL_MINUTES = 1440;

const headerEntrySchema = new mongoose.Schema(
  {
    key: { type: String, required: true, trim: true, maxlength: 200 },
    value: { type: String, default: '', maxlength: 2000 },
    enabled: { type: Boolean, default: true },
    redacted: { type: Boolean, default: false },
  },
  { _id: false }
);

const endpointSchema = new mongoose.Schema(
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
      required: [true, 'Project is required'],
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Endpoint name is required'],
      trim: true,
      minlength: [2, 'Endpoint name must be at least 2 characters'],
      maxlength: [100, 'Endpoint name cannot exceed 100 characters'],
    },
    url: {
      type: String,
      required: [true, 'Endpoint URL is required'],
      trim: true,
      maxlength: [2048, 'URL is too long'],
    },
    method: {
      type: String,
      enum: ['GET', 'POST', 'PUT', 'DELETE'],
      default: 'GET',
      required: true,
    },
    expectedStatus: {
      type: Number,
      default: 200,
      min: [100, 'Expected status must be >= 100'],
      max: [599, 'Expected status must be <= 599'],
    },
    intervalMinutes: {
      type: Number,
      default: 5,
      min: [MIN_INTERVAL_MINUTES, `Interval must be at least ${MIN_INTERVAL_MINUTES} minute`],
      max: [MAX_INTERVAL_MINUTES, `Interval cannot exceed ${MAX_INTERVAL_MINUTES} minutes`],
    },
    timeoutMs: {
      type: Number,
      default: 10000,
      min: [1000, 'Timeout must be at least 1000 ms'],
      max: [30000, 'Timeout cannot exceed 30000 ms'],
    },
    slowThresholdMs: {
      type: Number,
      default: 1500,
      min: [100, 'Slow threshold must be at least 100 ms'],
      max: [30000, 'Slow threshold cannot exceed 30000 ms'],
    },
    headers: {
      type: [headerEntrySchema],
      default: [],
    },
    bodyText: {
      type: String,
      default: '',
      maxlength: 20000,
    },
    enabled: {
      type: Boolean,
      default: true,
      index: true,
    },
    responseSchema: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    lastCheckedAt: {
      type: Date,
      default: null,
    },
    nextCheckAt: {
      type: Date,
      default: null,
      index: true,
    },
    lastStatus: {
      type: Number,
      default: null,
    },
    lastDurationMs: {
      type: Number,
      default: null,
    },
    lastOutcome: {
      type: String,
      enum: ['pending', 'healthy', 'slow', 'failing', 'paused'],
      default: 'pending',
    },
    lastError: {
      type: String,
      default: '',
      maxlength: 500,
    },
    lastSchemaValid: {
      type: Boolean,
      default: null,
    },
    lastSchemaError: {
      type: String,
      default: '',
      maxlength: 500,
    },
  },
  {
    timestamps: true,
  }
);

endpointSchema.set('toJSON', {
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
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

const Endpoint = mongoose.model('Endpoint', endpointSchema);

export default Endpoint;
