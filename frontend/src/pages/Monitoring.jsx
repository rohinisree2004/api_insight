import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { endpointsApi, monitoringApi, projectsApi } from '../services/api';

export default function Monitoring() {
  const [logs, setLogs] = useState([]);
  const [scheduler, setScheduler] = useState(null);
  const [counts, setCounts] = useState(null);
  const [projects, setProjects] = useState([]);
  const [endpoints, setEndpoints] = useState([]);

  const [endpointFilter, setEndpointFilter] = useState('');
  const [projectFilter, setProjectFilter] = useState('');
  const [successFilter, setSuccessFilter] = useState('');
  const [triggerFilter, setTriggerFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadMonitoring = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [logsRes, statusRes, projRes, epRes] = await Promise.all([
        monitoringApi.logs({
          endpointId: endpointFilter,
          projectId: projectFilter,
          success: successFilter,
          trigger: triggerFilter,
          limit: 100,
        }),
        monitoringApi.status(),
        projectsApi.list(),
        endpointsApi.list(),
      ]);

      setLogs(logsRes.logs || []);
      setScheduler(statusRes.scheduler || null);
      setCounts(statusRes.counts || null);
      setProjects(projRes.projects || []);
      setEndpoints(epRes.endpoints || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [endpointFilter, projectFilter, successFilter, triggerFilter]);

  useEffect(() => {
    loadMonitoring();
  }, [loadMonitoring]);

  return (
    <div className="page-stack">
      {scheduler && (
        <section className="stats-grid" aria-label="Scheduler overview">
          <div className="stat-card">
            <div className="stat-label">Scheduler Process</div>
            <div className="stat-value">
              {scheduler.running ? 'Active' : 'Stopped'}
            </div>
            <div className="stat-hint">Cron: {scheduler.schedule}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Active Monitors</div>
            <div className="stat-value">{counts?.enabledEndpoints ?? 0}</div>
            <div className="stat-hint">
              Disabled: {counts?.disabledEndpoints ?? 0} • Total:{' '}
              {counts?.totalEndpoints ?? 0}
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Last Scheduler Tick</div>
            <div className="stat-value" style={{ fontSize: '1.1rem' }}>
              {scheduler.lastTickAt
                ? new Date(scheduler.lastTickAt).toLocaleTimeString()
                : 'Pending'}
            </div>
            <div className="stat-hint">
              Total ticks: {scheduler.totalTicks} • Running checks:{' '}
              {scheduler.activeChecksCount}
            </div>
          </div>
        </section>
      )}

      {scheduler && (
        <div className="info-banner">
          <strong>Important:</strong> {scheduler.note} If you stop the backend
          server, scheduled checks pause until you start it again.
        </div>
      )}

      <section className="card">
        <div className="card-header">
          <div>
            <h2>Monitoring Logs ({logs.length})</h2>
            <p className="muted-text">
              Timestamped manual and scheduled health check results.
            </p>
          </div>
          <div className="button-row">
            <Link to="/endpoints" className="btn btn-secondary btn-sm">
              Manage Endpoints
            </Link>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={loadMonitoring}
              disabled={loading}
            >
              {loading ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>
        </div>

        {error && <div className="error-banner">{error}</div>}

        <div className="filter-bar" style={{ marginBottom: 16 }}>
          <select
            aria-label="Filter by endpoint"
            value={endpointFilter}
            onChange={(e) => setEndpointFilter(e.target.value)}
          >
            <option value="">All Endpoints</option>
            {endpoints.map((ep) => (
              <option key={ep.id} value={ep.id}>
                {ep.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by project"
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

          <select
            aria-label="Filter by outcome"
            value={successFilter}
            onChange={(e) => setSuccessFilter(e.target.value)}
          >
            <option value="">All Outcomes</option>
            <option value="true">Success</option>
            <option value="false">Failed</option>
          </select>

          <select
            aria-label="Filter by trigger"
            value={triggerFilter}
            onChange={(e) => setTriggerFilter(e.target.value)}
          >
            <option value="">All Triggers</option>
            <option value="scheduled">Scheduled</option>
            <option value="manual">Manual</option>
          </select>
        </div>

        {loading ? (
          <p className="muted-text">Loading monitor logs...</p>
        ) : logs.length === 0 ? (
          <p className="muted-text">
            No monitoring logs recorded yet. Register an endpoint and click{' '}
            <strong>Check Now</strong> or wait for the next scheduled check.
          </p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Endpoint</th>
                  <th>Trigger</th>
                  <th>Method</th>
                  <th>Status</th>
                  <th>Duration</th>
                  <th>Schema</th>
                  <th>Outcome</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td className="mono-cell">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td>{log.endpoint?.name || 'Endpoint'}</td>
                    <td>
                      <span className="badge badge-neutral">{log.trigger}</span>
                    </td>
                    <td>
                      <span className="method-pill">{log.method}</span>
                    </td>
                    <td>
                      {log.status !== null
                        ? `${log.status} (exp ${log.expectedStatus})`
                        : log.failureReason}
                    </td>
                    <td>
                      {log.durationMs} ms{' '}
                      {log.slowResponse && (
                        <span className="badge badge-warning">Slow</span>
                      )}
                    </td>
                    <td>
                      {!log.schemaValidation?.checked ? (
                        <span className="muted-text">—</span>
                      ) : log.schemaValidation.valid ? (
                        <span className="badge badge-success">Pass</span>
                      ) : (
                        <span className="badge badge-danger">Mismatch</span>
                      )}
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          log.success ? 'badge-success' : 'badge-danger'
                        }`}
                      >
                        {log.success ? 'Success' : 'Failed'}
                      </span>
                    </td>
                    <td className="muted-text">
                      {log.schemaValidation?.checked &&
                      !log.schemaValidation.valid &&
                      log.schemaValidation.errors?.length > 0
                        ? log.schemaValidation.errors.join(' | ')
                        : log.errorMessage || 'OK'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
