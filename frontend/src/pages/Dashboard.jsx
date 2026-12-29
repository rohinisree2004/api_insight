import { Link } from 'react-router-dom';
import {
  sampleEndpoints,
  sampleIncidents,
  sampleLogs,
  sampleSummary,
} from '../data/sampleData';

export default function Dashboard() {
  const maxLatency = Math.max(...sampleLogs.map((log) => log.durationMs), 1);
  const healthyPct = Math.round(
    (sampleSummary.healthyEndpoints / sampleSummary.totalEndpoints) * 100
  );
  const degradedPct = 100 - healthyPct;

  return (
    <div className="page-stack">
      <div className="info-banner">
        <strong>Phase 1 Shell:</strong> Numbers, charts, and tables below use
        temporary sample data. Real database metrics and Recharts visualizations
        will be connected in Phases 2–12.
      </div>

      <section className="stats-grid" aria-label="Monitoring summary">
        <div className="stat-card">
          <div className="stat-label">Total Endpoints</div>
          <div className="stat-value">{sampleSummary.totalEndpoints}</div>
          <div className="stat-hint">Registered across sample projects</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Healthy</div>
          <div className="stat-value text-success">
            {sampleSummary.healthyEndpoints}
          </div>
          <div className="stat-hint">Passing status & schema checks</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Failing / Degraded</div>
          <div className="stat-value text-danger">
            {sampleSummary.failingEndpoints}
          </div>
          <div className="stat-hint">Needs attention</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Response Time</div>
          <div className="stat-value">{sampleSummary.avgResponseMs} ms</div>
          <div className="stat-hint">
            Open incidents: {sampleSummary.openIncidents} • ML anomalies:{' '}
            {sampleSummary.anomaliesLast24h}
          </div>
        </div>
      </section>

      <div className="two-col-grid">
        <section className="card">
          <div className="card-header">
            <h2>Latency Snapshot</h2>
            <span className="badge badge-neutral">Sample Preview</span>
          </div>
          <div className="chart-bars">
            {sampleLogs.map((log) => {
              const widthPct = Math.max(
                Math.round((log.durationMs / maxLatency) * 100),
                8
              );
              return (
                <div key={log.id} className="chart-bar-row">
                  <span className="chart-bar-label">{log.endpoint}</span>
                  <div className="chart-bar-track">
                    <div
                      className={`chart-bar-fill ${
                        log.status >= 200 && log.status < 300
                          ? ''
                          : 'chart-bar-fill-muted'
                      }`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                  <span className="chart-bar-value">{log.durationMs} ms</span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <h2>Endpoint Health Ratio</h2>
            <span className="badge badge-neutral">{healthyPct}% Healthy</span>
          </div>
          <p className="muted-text">
            Proportion of sample endpoints passing HTTP and JSON Schema checks.
          </p>
          <div
            className="distribution-track"
            role="img"
            aria-label={`${healthyPct}% healthy, ${degradedPct}% failing or degraded`}
          >
            <div
              className="distribution-segment-healthy"
              style={{ width: `${healthyPct}%` }}
            />
            <div
              className="distribution-segment-degraded"
              style={{ width: `${degradedPct}%` }}
            />
          </div>
          <div className="distribution-legend">
            <span className="legend-item">
              <span className="legend-swatch legend-swatch-healthy" />
              Healthy ({sampleSummary.healthyEndpoints})
            </span>
            <span className="legend-item">
              <span className="legend-swatch legend-swatch-degraded" />
              Failing / Degraded ({sampleSummary.failingEndpoints})
            </span>
          </div>
        </section>
      </div>

      <div className="two-col-grid">
        <section className="card">
          <div className="card-header">
            <h2>Recent Monitor Checks</h2>
            <Link to="/monitoring" className="text-link">
              View all logs →
            </Link>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Endpoint</th>
                  <th>Status</th>
                  <th>Latency</th>
                  <th>Schema</th>
                </tr>
              </thead>
              <tbody>
                {sampleLogs.map((log) => (
                  <tr key={log.id}>
                    <td>{log.endpoint}</td>
                    <td>
                      <span
                        className={`badge ${
                          log.status >= 200 && log.status < 300
                            ? 'badge-success'
                            : 'badge-danger'
                        }`}
                      >
                        {log.status}
                      </span>
                    </td>
                    <td>{log.durationMs} ms</td>
                    <td>{log.schema}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <h2>Active Incidents</h2>
            <Link to="/incidents" className="text-link">
              Open Incidents →
            </Link>
          </div>
          <div className="list-stack">
            {sampleIncidents.map((inc) => (
              <div key={inc.id} className="list-item-box">
                <div className="list-item-top">
                  <strong>{inc.endpoint}</strong>
                  <span
                    className={`badge ${
                      inc.status === 'Open' ? 'badge-danger' : 'badge-warning'
                    }`}
                  >
                    {inc.status}
                  </span>
                </div>
                <div className="muted-text">
                  {inc.category} • {inc.occurrences} occurrences
                </div>
                <p className="small-copy">{inc.aiSummary}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="card">
        <div className="card-header">
          <h2>Monitored Endpoints Snapshot</h2>
          <Link to="/endpoints" className="text-link">
            Manage endpoints →
          </Link>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Project</th>
                <th>Method</th>
                <th>Interval</th>
                <th>Health</th>
              </tr>
            </thead>
            <tbody>
              {sampleEndpoints.map((ep) => (
                <tr key={ep.id}>
                  <td>{ep.name}</td>
                  <td>{ep.project}</td>
                  <td>
                    <span className="method-pill">{ep.method}</span>
                  </td>
                  <td>{ep.interval}</td>
                  <td>
                    <span
                      className={`badge ${
                        ep.health === 'Healthy'
                          ? 'badge-success'
                          : ep.health === 'Failing'
                            ? 'badge-danger'
                            : 'badge-neutral'
                      }`}
                    >
                      {ep.health}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
