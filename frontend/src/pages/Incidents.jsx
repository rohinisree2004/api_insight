import { sampleIncidents } from '../data/sampleData';

export default function Incidents() {
  return (
    <div className="page-stack">
      <div className="info-banner">
        <strong>Placeholder Page:</strong> Alert grouping, incident workflows,
        and backend-sanitized Gemini AI suggestions arrive in Phases 10–11.
      </div>

      <section className="list-stack">
        {sampleIncidents.map((inc) => (
          <article key={inc.id} className="card">
            <div className="card-header">
              <div>
                <h3>
                  {inc.endpoint} — {inc.category}
                </h3>
                <p className="muted-text">
                  First seen: {inc.firstSeen} • Last seen: {inc.lastSeen} •
                  Occurrences: {inc.occurrences}
                </p>
              </div>
              <span
                className={`badge ${
                  inc.status === 'Resolved'
                    ? 'badge-success'
                    : inc.status === 'Acknowledged'
                      ? 'badge-warning'
                      : 'badge-danger'
                }`}
              >
                {inc.status}
              </span>
            </div>

            <div className="diagnosis-box">{inc.aiSummary}</div>

            <div className="button-row">
              <button type="button" className="btn btn-secondary btn-sm" disabled>
                Acknowledge (Phase 11)
              </button>
              <button type="button" className="btn btn-primary btn-sm" disabled>
                Mark Resolved (Phase 11)
              </button>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
