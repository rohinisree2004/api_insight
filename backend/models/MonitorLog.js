import mongoose from 'mongoose';

const monitorLogSchema = new mongoose.Schema(
  {
    endpoint: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Endpoint',
      required: [true, 'Endpoint is required'],
      index: true,
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: [true, 'Project is required'],
      index: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Owner is required'],
      index: true,
    },
    trigger: {
      type: String,
      enum: ['manual', 'scheduled'],
      default: 'scheduled',
      required: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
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
    },
    expectedStatus: {
      type: Number,
      required: true,
    },
    status: {
      type: Number,
      default: null,
    },
    statusText: {
      type: String,
      default: '',
    },
    durationMs: {
      type: Number,
      default: 0,
    },
    sizeBytes: {
      type: Number,
      default: 0,
    },
    success: {
      type: Boolean,
      required: true,
    },
    slowResponse: {
      type: Boolean,
      default: false,
    },
    failureReason: {
      type: String,
      enum: [
        'none',
        'unexpected_status',
        'schema_mismatch',
        'timeout',
        'network',
        'ssrf_blocked',
        'size_limit',
        'unknown',
      ],
      default: 'none',
    },
    errorMessage: {
      type: String,
      default: '',
      maxlength: 500,
    },
    schemaValidation: {
      checked: { type: Boolean, default: false },
      valid: { type: Boolean, default: null },
      summary: { type: String, default: '', maxlength: 500 },
      errors: { type: [String], default: [] },
    },
  },
  {
    timestamps: true,
  }
);

monitorLogSchema.set('toJSON', {
  transform(_doc, ret) {
    ret.id = ret._id.toString();
    ret.owner = ret.owner ? ret.owner.toString() : ret.owner;
    if (ret.endpoint && typeof ret.endpoint === 'object' && ret.endpoint._id) {
      ret.endpoint = {
        id: ret.endpoint._id.toString(),
        name: ret.endpoint.name,
      };
    } else if (ret.endpoint) {
      ret.endpoint = ret.endpoint.toString();
    }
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

const MonitorLog = mongoose.model('MonitorLog', monitorLogSchema);

export default MonitorLog;
