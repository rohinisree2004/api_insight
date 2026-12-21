import mongoose from 'mongoose';

const keyValueEntrySchema = new mongoose.Schema(
  {
    key: { type: String, required: true, trim: true, maxlength: 200 },
    value: { type: String, default: '', maxlength: 2000 },
    enabled: { type: Boolean, default: true },
    redacted: { type: Boolean, default: false },
  },
  { _id: false }
);

const savedRequestSchema = new mongoose.Schema(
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
      required: [true, 'Project association is required'],
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Saved request name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    method: {
      type: String,
      enum: ['GET', 'POST', 'PUT', 'DELETE'],
      required: true,
      default: 'GET',
    },
    url: {
      type: String,
      required: [true, 'URL is required'],
      trim: true,
      maxlength: [2048, 'URL is too long'],
    },
    queryParams: {
      type: [keyValueEntrySchema],
      default: [],
    },
    headers: {
      type: [keyValueEntrySchema],
      default: [],
    },
    auth: {
      type: {
        type: String,
        enum: ['none', 'bearer', 'basic', 'apikey'],
        default: 'none',
      },
      headerName: {
        type: String,
        default: '',
        trim: true,
        maxlength: 100,
      },
      hasSecret: {
        type: Boolean,
        default: false,
      },
    },
    bodyText: {
      type: String,
      default: '',
      maxlength: 20000,
    },
  },
  {
    timestamps: true,
  }
);

savedRequestSchema.set('toJSON', {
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

const SavedRequest = mongoose.model('SavedRequest', savedRequestSchema);

export default SavedRequest;
