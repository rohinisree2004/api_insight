import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { endpointsApi, monitoringApi, projectsApi } from '../services/api';

const INTERVAL_OPTIONS = [
  { value: 1, label: 'Every 1 min' },
  { value: 5, label: 'Every 5 min' },
  { value: 10, label: 'Every 10 min' },
  { value: 15, label: 'Every 15 min' },
  { value: 30, label: 'Every 30 min' },
  { value: 60, label: 'Every 1 hour' },
  { value: 1440, label: 'Every 24 hours' },
];

const EXAMPLE_ENDPOINT_SCHEMA = JSON.stringify(
  {
    type: 'object',
    required: ['userId', 'id', 'title'],
    properties: {
      userId: { type: 'number' },
      id: { type: 'number' },
      title: { type: 'string' },
    },
  },
  null,
  2
);

function formatDateTime(value) {
  if (!value) return '—';
  return new Date(value).toLocaleString();
}

export default function Endpoints() {
  const [projects, setProjects] = useState([]);
  const [endpoints, setEndpoints] = useState([]);
  const [scheduler, setScheduler] = useState(null);
  const [projectFilter, setProjectFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Create form state
  const [projectId, setProjectId] = useState('');
  const [name, setName] = useState('');
  const [method, setMethod] = useState('GET');
  const [url, setUrl] = useState('');
  const [expectedStatus, setExpectedStatus] = useState(200);
  const [intervalMinutes, setIntervalMinutes] = useState(5);
  const [timeoutMs, setTimeoutMs] = useState(10000);
  const [slowThresholdMs, setSlowThresholdMs] = useState(1500);
  const [bodyText, setBodyText] = useState('');
  const [schemaText, setSchemaText] = useState('');
  const [creating, setCreating] = useState(false);

  // Action & Edit state
  const [checkingId, setCheckingId] = useState(null);
  const [togglingId, setTogglingId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [projRes, epRes, statusRes] = await Promise.all([
        projectsApi.list(),
        endpointsApi.list({ projectId: projectFilter }),
        monitoringApi.status(),
      ]);

      const projList = projRes.projects || [];
      setProjects(projList);
      setProjectId((prev) =>
        prev && projList.some((p) => p.id === prev)
          ? prev
          : projList[0]?.id || ''
      );
      setEndpoints(epRes.endpoints || []);
      setScheduler(statusRes.scheduler || null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [projectFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');
    setCreating(true);

    try {
      const res = await endpointsApi.create({
        projectId,
        name,
        method,
        url,
        expectedStatus: Number(expectedStatus),
        intervalMinutes: Number(intervalMinutes),
        timeoutMs: Number(timeoutMs),
        slowThresholdMs: Number(slowThresholdMs),
        bodyText: method === 'GET' ? '' : bodyText,
        responseSchema: schemaText,
      });

      setEndpoints((prev) => [res.endpoint, ...prev]);
      setName('');
      setUrl('');
      setBodyText('');
      setSchemaText('');
      setNotice(
        `Registered "${res.endpoint.name}" (next check scheduled for ${formatDateTime(res.endpoint.nextCheckAt)}).`
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  };

  const handleCheckNow = async (ep) => {
    setError('');
    setNotice('');
    setCheckingId(ep.id);

    try {
      const res = await endpointsApi.checkNow(ep.id);
      setEndpoints((prev) =>
        prev.map((item) => (item.id === ep.id ? res.endpoint : item))
      );
      const outcomeLabel = res.log.success
        ? `Passed (${res.log.status} in ${res.log.durationMs} ms)`
        : `Failed (${res.log.errorMessage || res.log.failureReason})`;
      setNotice(`Checked "${ep.name}": ${outcomeLabel}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setCheckingId(null);
    }
  };

  const handleToggle = async (ep) => {
    setError('');
    setNotice('');
    setTogglingId(ep.id);

    try {
      const res = await endpointsApi.toggle(ep.id);
      setEndpoints((prev) =>
        prev.map((item) => (item.id === ep.id ? res.endpoint : item))
      );
      setNotice(
        `"${res.endpoint.name}" is now ${res.endpoint.enabled ? 'Enabled' : 'Disabled'}.`
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setTogglingId(null);
    }
  };

  const startEdit = (ep) => {
    setEditingId(ep.id);
    setEditForm({
      name: ep.name,
      url: ep.url,
      method: ep.method,
      expectedStatus: ep.expectedStatus,
      intervalMinutes: ep.intervalMinutes,
      timeoutMs: ep.timeoutMs,
      slowThresholdMs: ep.slowThresholdMs,
      schemaText: ep.responseSchema
        ? JSON.stringify(ep.responseSchema, null, 2)
        : '',
    });
    setError('');
    setNotice('');
  };

  const handleSaveEdit = async (event, id) => {
    event.preventDefault();
    setError('');
    setNotice('');

    try {
      const res = await endpointsApi.update(id, {
        ...editForm,
        expectedStatus: Number(editForm.expectedStatus),
        intervalMinutes: Number(editForm.intervalMinutes),
        timeoutMs: Number(editForm.timeoutMs),
        slowThresholdMs: Number(editForm.slowThresholdMs),
        responseSchema: editForm.schemaText,
      });
      setEndpoints((prev) =>
        prev.map((item) => (item.id === id ? res.endpoint : item))
      );
      setEditingId(null);
      setEditForm(null);
      setNotice(`Updated "${res.endpoint.name}".`);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (ep) => {
    setError('');
    setNotice('');
    try {
      await endpointsApi.remove(ep.id);
      setEndpoints((prev) => prev.filter((item) => item.id !== ep.id));
      setNotice(`Deleted "${ep.name}" and its monitor logs.`);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="page-stack">
      {scheduler && (
        <div className="info-banner">
          <strong>Scheduler Status:</strong>{' '}
          {scheduler.running
            ? `Running (${scheduler.schedule})`
            : 'Stopped'}{' '}
          • {scheduler.note}
        </div>
      )}

      <section className="card">
        <div className="card-header">
          <div>
            <h2>Register Monitored Endpoint</h2>
            <p className="muted-text">
              Configure periodic checks (1–1440 min) with SSRF protection.
            </p>
          </div>
          <Link to="/monitoring" className="btn btn-secondary btn-sm">
            View Monitor Logs →
          </Link>
        </div>

        {error && <div className="error-banner">{error}</div>}
        {notice && <div className="success-banner">{notice}</div>}

        {projects.length === 0 && !loading ? (
          <div className="info-banner">
            Create a project first on the <Link to="/projects">Projects</Link>{' '}
            page before registering endpoints.
          </div>
        ) : (
          <form onSubmit={handleCreate} className="form-stack">
            <div className="two-col-grid">
              <div className="form-group">
                <label htmlFor="ep-project">Project</label>
                <select
                  id="ep-project"
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  required
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="ep-name">Endpoint Name</label>
                <input
                  id="ep-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Public Posts Health"
                  minLength={2}
                  required
                />
              </div>
            </div>

            <div className="request-bar">
              <select
                aria-label="HTTP method"
                value={method}
                onChange={(e) => setMethod(e.target.value)}
              >
                <option value="GET">GET</option>
                <option value="POST">POST</option>
                <option value="PUT">PUT</option>
                <option value="DELETE">DELETE</option>
              </select>
              <input
                type="url"
                aria-label="Endpoint URL"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://jsonplaceholder.typicode.com/posts/1"
                required
              />
              <button
                type="submit"
                className="btn btn-primary"
                disabled={creating || !projectId}
              >
                {creating ? 'Registering...' : 'Register Endpoint'}
              </button>
            </div>

            <div className="stats-grid">
              <div className="form-group">
                <label htmlFor="ep-interval">Check Interval</label>
                <select
                  id="ep-interval"
                  value={intervalMinutes}
                  onChange={(e) => setIntervalMinutes(Number(e.target.value))}
                >
                  {INTERVAL_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="ep-status">Expected HTTP Status</label>
                <input
                  id="ep-status"
                  type="number"
                  min="100"
                  max="599"
                  value={expectedStatus}
                  onChange={(e) => setExpectedStatus(Number(e.target.value))}
                />
              </div>

              <div className="form-group">
                <label htmlFor="ep-timeout">Timeout (ms)</label>
                <select
                  id="ep-timeout"
                  value={timeoutMs}
                  onChange={(e) => setTimeoutMs(Number(e.target.value))}
                >
                  <option value={3000}>3000 ms</option>
                  <option value={5000}>5000 ms</option>
                  <option value={10000}>10000 ms</option>
                  <option value={20000}>20000 ms</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="ep-slow">Slow Threshold (ms)</label>
                <input
                  id="ep-slow"
                  type="number"
                  min="100"
                  max="30000"
                  step="100"
                  value={slowThresholdMs}
                  onChange={(e) => setSlowThresholdMs(Number(e.target.value))}
                />
              </div>
            </div>

            {method !== 'GET' && (
              <div className="form-group">
                <label htmlFor="ep-body">Optional JSON Body</label>
                <textarea
                  id="ep-body"
                  rows={3}
                  value={bodyText}
                  onChange={(e) => setBodyText(e.target.value)}
                  placeholder='{ "ping": true }'
                />
              </div>
            )}

            <div className="form-group">
              <div className="card-header" style={{ marginBottom: 4 }}>
                <label htmlFor="ep-schema">
                  Optional Response JSON Schema (Contract)
                </label>
                <div className="button-row">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setSchemaText(EXAMPLE_ENDPOINT_SCHEMA)}
                  >
                    Insert Example Schema
                  </button>
                  {schemaText && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setSchemaText('')}
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
              <textarea
                id="ep-schema"
                rows={4}
                value={schemaText}
                onChange={(e) => setSchemaText(e.target.value)}
                placeholder='{ "type": "object", "required": ["id"], "properties": { "id": { "type": "number" } } }'
              />
            </div>
          </form>
        )}
      </section>

      <section className="card">
        <div className="card-header">
          <h2>Registered Endpoints ({endpoints.length})</h2>
          <div className="filter-bar">
            <select
              aria-label="Filter endpoints by project"
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
            >
              <option value="">All Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={loadData}
              disabled={loading}
            >
              Refresh
            </button>
          </div>
        </div>

        {loading ? (
          <p className="muted-text">Loading endpoints...</p>
        ) : endpoints.length === 0 ? (
          <p className="muted-text">
            No endpoints registered yet. Add one above to start monitoring.
          </p>
        ) : (
          <div className="list-stack">
            {endpoints.map((ep) => (
              <div key={ep.id} className="list-item-box">
                {editingId === ep.id && editForm ? (
                  <form
                    onSubmit={(e) => handleSaveEdit(e, ep.id)}
                    className="form-stack"
                  >
                    <div className="two-col-grid">
                      <div className="form-group">
                        <label>Name</label>
                        <input
                          type="text"
                          value={editForm.name}
                          onChange={(e) =>
                            setEditForm({ ...editForm, name: e.target.value })
                          }
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label>URL</label>
                        <input
                          type="url"
                          value={editForm.url}
                          onChange={(e) =>
                            setEditForm({ ...editForm, url: e.target.value })
                          }
                          required
                        />
                      </div>
                    </div>
                    <div className="stats-grid">
                      <div className="form-group">
                        <label>Method</label>
                        <select
                          value={editForm.method}
                          onChange={(e) =>
                            setEditForm({ ...editForm, method: e.target.value })
                          }
                        >
                          <option value="GET">GET</option>
                          <option value="POST">POST</option>
                          <option value="PUT">PUT</option>
                          <option value="DELETE">DELETE</option>
                        </select>
                      </div>
                      <div className="form-group">
                        <label>Interval</label>
                        <select
                          value={editForm.intervalMinutes}
                          onChange={(e) =>
                            setEditForm({
                              ...editForm,
                              intervalMinutes: Number(e.target.value),
                            })
                          }
                        >
                          {INTERVAL_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="form-group">
                        <label>Expected Status</label>
                        <input
                          type="number"
                          min="100"
                          max="599"
                          value={editForm.expectedStatus}
                          onChange={(e) =>
                            setEditForm({
                              ...editForm,
                              expectedStatus: Number(e.target.value),
                            })
                          }
                        />
                      </div>
                      <div className="form-group">
                        <label>Slow Threshold (ms)</label>
                        <input
                          type="number"
                          min="100"
                          max="30000"
                          value={editForm.slowThresholdMs}
                          onChange={(e) =>
                            setEditForm({
                              ...editForm,
                              slowThresholdMs: Number(e.target.value),
                            })
                          }
                        />
                      </div>
                    </div>
                    <div className="form-group">
                      <div className="card-header" style={{ marginBottom: 4 }}>
                        <label>Response JSON Schema (leave blank to remove)</label>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() =>
                            setEditForm({
                              ...editForm,
                              schemaText: EXAMPLE_ENDPOINT_SCHEMA,
                            })
                          }
                        >
                          Insert Example Schema
                        </button>
                      </div>
                      <textarea
                        rows={4}
                        value={editForm.schemaText}
                        onChange={(e) =>
                          setEditForm({
                            ...editForm,
                            schemaText: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div className="button-row">
                      <button type="submit" className="btn btn-primary btn-sm">
                        Save Changes
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setEditingId(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="list-item-top">
                      <div>
                        <strong>{ep.name}</strong>{' '}
                        <span className="method-pill">{ep.method}</span>{' '}
                        {ep.project?.name && (
                          <span className="badge badge-neutral">
                            {ep.project.name}
                          </span>
                        )}
                      </div>
                      <div className="inline-badges">
                        <span className="badge badge-neutral">
                          Every {ep.intervalMinutes} min
                        </span>
                        <span className="badge badge-neutral">
                          {ep.responseSchema ? 'Schema Attached' : 'No Schema'}
                        </span>
                        {ep.lastSchemaValid === true && (
                          <span className="badge badge-success">Schema Pass</span>
                        )}
                        {ep.lastSchemaValid === false && (
                          <span className="badge badge-danger">
                            Schema Mismatch
                          </span>
                        )}
                        <span
                          className={`badge ${
                            ep.enabled ? 'badge-success' : 'badge-neutral'
                          }`}
                        >
                          {ep.enabled ? 'Enabled' : 'Disabled'}
                        </span>
                        <span
                          className={`badge ${
                            ep.lastOutcome === 'healthy'
                              ? 'badge-success'
                              : ep.lastOutcome === 'slow'
                                ? 'badge-warning'
                                : ep.lastOutcome === 'failing'
                                  ? 'badge-danger'
                                  : 'badge-neutral'
                          }`}
                        >
                          {ep.lastOutcome}
                        </span>
                      </div>
                    </div>

                    <div className="mono-cell muted-text">{ep.url}</div>

                    <div className="small-copy muted-text">
                      <strong>Last Check:</strong>{' '}
                      {ep.lastCheckedAt
                        ? `${formatDateTime(ep.lastCheckedAt)} (${
                            ep.lastStatus ?? 'No HTTP status'
                          }, ${ep.lastDurationMs ?? 0} ms)`
                        : 'Not checked yet'}{' '}
                      • <strong>Next Check:</strong>{' '}
                      {ep.enabled ? formatDateTime(ep.nextCheckAt) : 'Paused'}
                    </div>

                    {ep.lastError && (
                      <div className="small-copy">
                        <strong>Last Error:</strong> {ep.lastError}
                      </div>
                    )}

                    <div className="project-actions">
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={checkingId === ep.id}
                        onClick={() => handleCheckNow(ep)}
                      >
                        {checkingId === ep.id ? 'Checking...' : 'Check Now'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={togglingId === ep.id}
                        onClick={() => handleToggle(ep)}
                      >
                        {ep.enabled ? 'Disable' : 'Enable'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => startEdit(ep)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDelete(ep)}
                      >
                        Delete
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
