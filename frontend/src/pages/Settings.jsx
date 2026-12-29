import { useState } from 'react';

export default function Settings() {
  const [slowThresholdMs, setSlowThresholdMs] = useState(500);
  const [timeoutMs, setTimeoutMs] = useState(5000);
  const [mlEnabled, setMlEnabled] = useState(true);
  const [aiEnabled, setAiEnabled] = useState(true);

  return (
    <div className="page-stack">
      <div className="info-banner">
        <strong>Placeholder Page:</strong> Preferences below preview the layout;
        persistent saving is added once backend user settings are connected.
      </div>

      <section className="card settings-card">
        <div className="card-header">
          <h2>Monitoring & Diagnostics Settings</h2>
          <span className="badge badge-neutral">Layout Preview</span>
        </div>

        <form onSubmit={(e) => e.preventDefault()} className="form-stack">
          <div className="form-group">
            <label htmlFor="slow-threshold">
              Slow Response Alert Threshold (ms)
            </label>
            <input
              id="slow-threshold"
              type="number"
              min="100"
              step="50"
              value={slowThresholdMs}
              onChange={(e) => setSlowThresholdMs(Number(e.target.value))}
            />
          </div>

          <div className="form-group">
            <label htmlFor="request-timeout">Default Request Timeout (ms)</label>
            <input
              id="request-timeout"
              type="number"
              min="500"
              step="500"
              value={timeoutMs}
              onChange={(e) => setTimeoutMs(Number(e.target.value))}
            />
          </div>

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={mlEnabled}
              onChange={(e) => setMlEnabled(e.target.checked)}
            />
            <span>Enable Isolation Forest ML anomaly flags (Phase 9)</span>
          </label>

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={aiEnabled}
              onChange={(e) => setAiEnabled(e.target.checked)}
            />
            <span>
              Enable Gemini AI failure suggestions on backend alerts (Phase 10)
            </span>
          </label>

          <button type="submit" className="btn btn-primary" disabled>
            Save Preferences (Later Phase)
          </button>
        </form>
      </section>
    </div>
  );
}
