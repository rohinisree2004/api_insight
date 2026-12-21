import Project from '../models/Project.js';
import { findOwnedDocument } from '../utils/ownership.js';
import { sendError, sendSuccess } from '../utils/response.js';

/**
 * POST /api/projects
 * Creates a new API project owned by req.user.id.
 */
export async function createProject(req, res, next) {
  try {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const description =
      typeof req.body?.description === 'string'
        ? req.body.description.trim()
        : '';

    if (name.length < 2 || name.length > 100) {
      return sendError(
        res,
        'Project name must be between 2 and 100 characters.',
        400
      );
    }

    if (description.length > 500) {
      return sendError(
        res,
        'Project description cannot exceed 500 characters.',
        400
      );
    }

    const project = await Project.create({
      name,
      description,
      owner: req.user.id,
    });

    return sendSuccess(res, { project: project.toJSON() }, 201);
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/projects
 * Lists only projects belonging to the signed-in user.
 */
export async function listProjects(req, res, next) {
  try {
    const projects = await Project.find({ owner: req.user.id }).sort({
      createdAt: -1,
    });

    return sendSuccess(
      res,
      { projects: projects.map((project) => project.toJSON()) },
      200
    );
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/projects/:id
 * Returns a single project only if owned by the signed-in user.
 */
export async function getProjectById(req, res, next) {
  try {
    const result = await findOwnedDocument(Project, req.params.id, req.user.id, 'Project');
    if (result.error) {
      return sendError(res, result.error, result.statusCode);
    }

    return sendSuccess(res, { project: result.doc.toJSON() }, 200);
  } catch (err) {
    return next(err);
  }
}

/**
 * PUT/PATCH /api/projects/:id
 * Updates a project's name or description only if owned by the signed-in user.
 */
export async function updateProject(req, res, next) {
  try {
    const result = await findOwnedDocument(Project, req.params.id, req.user.id, 'Project');
    if (result.error) {
      return sendError(res, result.error, result.statusCode);
    }

    const project = result.doc;

    if (req.body?.name !== undefined) {
      const name =
        typeof req.body.name === 'string' ? req.body.name.trim() : '';
      if (name.length < 2 || name.length > 100) {
        return sendError(
          res,
          'Project name must be between 2 and 100 characters.',
          400
        );
      }
      project.name = name;
    }

    if (req.body?.description !== undefined) {
      if (typeof req.body.description !== 'string') {
        return sendError(res, 'Project description must be text.', 400);
      }
      const description = req.body.description.trim();
      if (description.length > 500) {
        return sendError(
          res,
          'Project description cannot exceed 500 characters.',
          400
        );
      }
      project.description = description;
    }

    await project.save();
    return sendSuccess(res, { project: project.toJSON() }, 200);
  } catch (err) {
    return next(err);
  }
}

/**
 * DELETE /api/projects/:id
 * Deletes a project only if owned by the signed-in user.
 */
export async function deleteProject(req, res, next) {
  try {
    const result = await findOwnedDocument(Project, req.params.id, req.user.id, 'Project');
    if (result.error) {
      return sendError(res, result.error, result.statusCode);
    }

    await result.doc.deleteOne();
    return sendSuccess(
      res,
      {
        message: 'Project deleted successfully.',
        deletedId: req.params.id,
      },
      200
    );
  } catch (err) {
    return next(err);
  }
}
