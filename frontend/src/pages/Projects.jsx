import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { projectsApi } from '../services/api';

export default function Projects() {
  const { user, logout } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  // Create form state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [creating, setCreating] = useState(false);

  // Edit & Delete state
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const loadProjects = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await projectsApi.list();
      setProjects(data.projects || []);
    } catch (err) {
      if (err.status === 401) {
        logout();
        return;
      }
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const handleCreate = async (event) => {
    event.preventDefault();
    setError('');
    setStatusMessage('');
    setCreating(true);

    try {
      const data = await projectsApi.create({ name, description });
      setProjects((prev) => [data.project, ...prev]);
      setName('');
      setDescription('');
      setStatusMessage(`Created project "${data.project.name}".`);
    } catch (err) {
      if (err.status === 401) {
        logout();
        return;
      }
      setError(err.message);
    } finally {
      setCreating(false);
    }
  };

  const startEdit = (project) => {
    setEditingId(project.id);
    setEditName(project.name);
    setEditDescription(project.description || '');
    setConfirmDeleteId(null);
    setError('');
    setStatusMessage('');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditName('');
    setEditDescription('');
  };

  const handleSaveEdit = async (event, projectId) => {
    event.preventDefault();
    setError('');
    setStatusMessage('');
    setSavingEdit(true);

    try {
      const data = await projectsApi.update(projectId, {
        name: editName,
        description: editDescription,
      });
      setProjects((prev) =>
        prev.map((item) => (item.id === projectId ? data.project : item))
      );
      setEditingId(null);
      setStatusMessage(`Updated project "${data.project.name}".`);
    } catch (err) {
      if (err.status === 401) {
        logout();
        return;
      }
      setError(err.message);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (projectId) => {
    setError('');
    setStatusMessage('');
    setDeletingId(projectId);

    try {
      await projectsApi.remove(projectId);
      setProjects((prev) => prev.filter((item) => item.id !== projectId));
      setConfirmDeleteId(null);
      setStatusMessage('Project deleted.');
    } catch (err) {
      if (err.status === 401) {
        logout();
        return;
      }
      setError(err.message);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="page-stack">
      <section className="card">
        <div className="card-header">
          <div>
            <h2>Create New Project</h2>
            <p className="muted-text">
              Signed in as <strong>{user?.name}</strong> ({user?.email}). Only
              you can view or modify these projects.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={loadProjects}
            disabled={loading}
          >
            Refresh
          </button>
        </div>

        {error && <div className="error-banner">{error}</div>}
        {statusMessage && <div className="success-banner">{statusMessage}</div>}

        <form onSubmit={handleCreate} className="inline-form">
          <div className="form-group">
            <label htmlFor="project-name">Project Name</label>
            <input
              id="project-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Payment Service"
              minLength={2}
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="project-desc">Description (optional)</label>
            <input
              id="project-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short summary of APIs in this project"
              maxLength={500}
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={creating}>
            {creating ? 'Saving...' : 'Create Project'}
          </button>
        </form>
      </section>

      {loading ? (
        <div className="card">
          <p className="muted-text">Loading your projects...</p>
        </div>
      ) : projects.length === 0 ? (
        <div className="card">
          <h3>No projects yet</h3>
          <p className="muted-text">
            Create your first API project using the form above.
          </p>
        </div>
      ) : (
        <section className="cards-grid">
          {projects.map((project) => (
            <article key={project.id} className="card">
              {editingId === project.id ? (
                <form
                  onSubmit={(e) => handleSaveEdit(e, project.id)}
                  className="form-stack"
                >
                  <div className="form-group">
                    <label htmlFor={`edit-name-${project.id}`}>
                      Project Name
                    </label>
                    <input
                      id={`edit-name-${project.id}`}
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      minLength={2}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor={`edit-desc-${project.id}`}>
                      Description
                    </label>
                    <input
                      id={`edit-desc-${project.id}`}
                      type="text"
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      maxLength={500}
                    />
                  </div>
                  <div className="button-row">
                    <button
                      type="submit"
                      className="btn btn-primary btn-sm"
                      disabled={savingEdit}
                    >
                      {savingEdit ? 'Saving...' : 'Save Changes'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={cancelEdit}
                      disabled={savingEdit}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="card-header">
                    <h3>{project.name}</h3>
                  </div>
                  <p className="muted-text">
                    {project.description || 'No description provided.'}
                  </p>
                  <div className="card-footer-meta">
                    Created:{' '}
                    {project.createdAt
                      ? new Date(project.createdAt).toLocaleDateString()
                      : 'Just now'}
                  </div>

                  <div className="project-actions">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => startEdit(project)}
                    >
                      Edit
                    </button>

                    {confirmDeleteId === project.id ? (
                      <>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(project.id)}
                          disabled={deletingId === project.id}
                        >
                          {deletingId === project.id
                            ? 'Deleting...'
                            : 'Confirm Delete'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => setConfirmDeleteId(null)}
                          disabled={deletingId === project.id}
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => setConfirmDeleteId(project.id)}
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </>
              )}
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
