import mongoose from 'mongoose';

/**
 * Loads a Mongoose document by ID and enforces that its `owner` matches userId.
 */
export async function findOwnedDocument(Model, id, userId, resourceName = 'Resource') {
  if (!mongoose.isValidObjectId(id)) {
    return { error: `Invalid ${resourceName.toLowerCase()} ID format.`, statusCode: 400 };
  }

  const doc = await Model.findById(id);
  if (!doc) {
    return { error: `${resourceName} not found.`, statusCode: 404 };
  }

  if (doc.owner.toString() !== userId) {
    return {
      error: `Access denied: you do not have permission for this ${resourceName.toLowerCase()}.`,
      statusCode: 403,
    };
  }

  return { doc };
}
