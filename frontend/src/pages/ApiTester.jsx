import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  historyApi,
  projectsApi,
  savedRequestsApi,
  testerApi,
} from '../services/api';

const makeRow = (key = '', value = '', enabled = true) => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  key,
  value,
  enabled,
});

const EXAMPLE_RESPONSE_SCHEMA = JSON.stringify(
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

const PRESETS = [
  {
    label: 'GET + Query Params',
    method: 'GET',
    url: 'https://jsonplaceholder.typicode.com/comments',
    queryParams: [{ key: 'postId', value: '1', enabled: true }],
    headers: [{ key: 'Accept', value: 'application/json', enabled: true }],
    authType: 'none',
    bodyText: '',
  },
  {
    label: 'POST JSON',
    method: 'POST',
    url: 'https://jsonplaceholder.typicode.com/posts',
    queryParams: [],
    headers: [{ key: 'Content-Type', value: 'application/json', enabled: true }],
    authType: 'none',
    bodyText: JSON.stringify(
      { title: 'API Insight Test', body: 'Created from API Tester', userId: 1 },
      null,
      2
    ),
  },
  {
    label: 'PUT JSON',
    method: 'PUT',
    url: 'https://jsonplaceholder.typicode.com/posts/1',
    queryParams: [],
    headers: [{ key: 'Content-Type', value: 'application/json', enabled: true }],
    authType: 'none',
    bodyText: JSON.stringify(
      { id: 1, title: 'Updated Title', body: 'Updated body', userId: 1 },
      null,
      2
    ),
  },
  {
    label: 'DELETE',
    method: 'DELETE',
    url: 'https://jsonplaceholder.typicode.com/posts/1',
    queryParams: [],
    headers: [],
    authType: 'none',
    bodyText: '',
  },
  {
    label: 'Non-JSON (HTML)',
    method: 'GET',
    url: 'https://example.com',
    queryParams: [],
    headers: [{ key: 'Accept', value: 'text/html', enabled: true }],
    authType: 'none',
    bodyText: '',
  },
  {
    label: '404 Error Test',
    method: 'GET',
    url: 'https://jsonplaceholder.typicode.com/posts/999999',
    queryParams: [],
    headers: [],
    authType: 'none',
    bodyText: '',
  },
  {
    label: 'SSRF Block Test',
    method: 'GET',
    url: 'http://localhost:5000/api/health',
    queryParams: [],
    headers: [],
    authType: 'none',
    bodyText: '',
  },
];

function formatBytes(bytes) {
  if (bytes === undefined || bytes === null) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(2)} KB`;
}

export default function ApiTester() {
  const { isAuthenticated } = useAuth();

  // Request builder state
  const [method, setMethod] = useState('GET');
  const [url, setUrl] = useState('https://jsonplaceholder.typicode.com/posts/1');
  const [timeoutMs, setTimeoutMs] = useState(10000);
  const [activeRequestTab, setActiveRequestTab] = useState('params');

  const [queryParams, setQueryParams] = useState([makeRow('', '', true)]);
  const [headers, setHeaders] = useState([
    makeRow('Accept', 'application/json', true),
  ]);

  const [authType, setAuthType] = useState('none');
  const [bearerToken, setBearerToken] = useState('');
  const [basicUsername, setBasicUsername] = useState('');
  const [basicPassword, setBasicPassword] = useState('');
  const [apiKeyHeader, setApiKeyHeader] = useState('X-API-Key');
  const [apiKeyValue, setApiKeyValue] = useState('');

  const [bodyText, setBodyText] = useState(
    '{\n  "title": "API Insight Test",\n  "body": "Hello from API Tester",\n  "userId": 1\n}'
  );
  const [schemaText, setSchemaText] = useState('');

  // Execution state
  const [sending, setSending] = useState(false);
  const [requestError, setRequestError] = useState(null);
  const [responseData, setResponseData] = useState(null);
  const [activeResponseTab, setActiveResponseTab] = useState('body');
  const [copied, setCopied] = useState(false);

  // Saved requests & history state (authenticated users)
  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [saveName, setSaveName] = useState('');
  const [loadedSavedId, setLoadedSavedId] = useState(null);
  const [savingRequest, setSavingRequest] = useState(false);
  const [libraryBanner, setLibraryBanner] = useState('');
  const [libraryError, setLibraryError] = useState('');

  const [libraryTab, setLibraryTab] = useState('saved');
  const [savedRequests, setSavedRequests] = useState([]);
  const [savedSearch, setSavedSearch] = useState('');
  const [savedProjectFilter, setSavedProjectFilter] = useState('');
  const [renamingId, setRenamingId] = useState(null);
  const [renameValue, setRenameValue] = useState('');

  const [historyItems, setHistoryItems] = useState([]);
  const [historySearch, setHistorySearch] = useState('');
  const [historyMethodFilter, setHistoryMethodFilter] = useState('');
  const [historyStatusFilter, setHistoryStatusFilter] = useState('');
  const [historyProjectFilter, setHistoryProjectFilter] = useState('');
  const [loadingLibrary, setLoadingLibrary] = useState(false);

  const loadProjectsAndSaved = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoadingLibrary(true);
    setLibraryError('');
    try {
      const [projRes, savedRes, histRes] = await Promise.all([
        projectsApi.list(),
        savedRequestsApi.list({
          q: savedSearch,
          projectId: savedProjectFilter,
        }),
        historyApi.list({
          q: historySearch,
          method: historyMethodFilter,
          status: historyStatusFilter,
          projectId: historyProjectFilter,
        }),
      ]);

      const projList = projRes.projects || [];
      setProjects(projList);
      setSelectedProjectId((prev) =>
        prev && projList.some((p) => p.id === prev)
          ? prev
          : projList[0]?.id || ''
      );
      setSavedRequests(savedRes.savedRequests || []);
      setHistoryItems(histRes.history || []);
    } catch (err) {
      setLibraryError(err.message);
    } finally {
      setLoadingLibrary(false);
    }
  }, [
    isAuthenticated,
    savedSearch,
    savedProjectFilter,
    historySearch,
    historyMethodFilter,
    historyStatusFilter,
    historyProjectFilter,
  ]);

  useEffect(() => {
    if (isAuthenticated) {
      loadProjectsAndSaved();
    } else {
      setProjects([]);
      setSavedRequests([]);
      setHistoryItems([]);
      setLoadedSavedId(null);
    }
  }, [isAuthenticated, loadProjectsAndSaved]);

  const updateRow = (setter, id, field, val) => {
    setter((prev) =>
      prev.map((row) => (row.id === id ? { ...row, [field]: val } : row))
    );
  };

  const removeRow = (setter, id) => {
    setter((prev) => {
      const next = prev.filter((row) => row.id !== id);
      return next.length > 0 ? next : [makeRow()];
    });
  };

  const applyPreset = (preset) => {
    setMethod(preset.method);
    setUrl(preset.url);
    setQueryParams(
      preset.queryParams.length > 0
        ? preset.queryParams.map((p) => makeRow(p.key, p.value, p.enabled))
        : [makeRow()]
    );
    setHeaders(
      preset.headers.length > 0
        ? preset.headers.map((h) => makeRow(h.key, h.value, h.enabled))
        : [makeRow()]
    );
    setAuthType(preset.authType);
    if (preset.bodyText) {
      setBodyText(preset.bodyText);
    }
    setLoadedSavedId(null);
    setRequestError(null);
    setLibraryBanner('');
  };

  const handleFormatJson = () => {
    if (!bodyText.trim()) return;
    try {
      const parsed = JSON.parse(bodyText);
      setBodyText(JSON.stringify(parsed, null, 2));
      setRequestError(null);
    } catch {
      setRequestError({
        message: 'Cannot format: Request body is not valid JSON.',
        errorType: 'validation',
      });
    }
  };

  const buildAuthPayload = () => {
    if (authType === 'bearer') {
      return { type: 'bearer', token: bearerToken };
    }
    if (authType === 'basic') {
      return { type: 'basic', username: basicUsername, password: basicPassword };
    }
    if (authType === 'apikey') {
      return { type: 'apikey', headerName: apiKeyHeader, apiKey: apiKeyValue };
    }
    return { type: 'none' };
  };

  const cleanEntriesForPayload = (rows) =>
    rows
      .filter((row) => row.enabled && row.key.trim())
      .map(({ key, value, enabled }) => ({
        key: key.trim(),
        value,
        enabled,
      }));

  const handleSend = async (event) => {
    event.preventDefault();
    setSending(true);
    setRequestError(null);
    setCopied(false);

    if (method !== 'GET' && bodyText.trim()) {
      try {
        JSON.parse(bodyText);
      } catch {
        setSending(false);
        setResponseData(null);
        setRequestError({
          message: 'Request body must be valid JSON before sending.',
          errorType: 'validation',
        });
        return;
      }
    }

    try {
      const data = await testerApi.execute({
        method,
        url: url.trim(),
        queryParams: cleanEntriesForPayload(queryParams),
        headers: cleanEntriesForPayload(headers),
        auth: buildAuthPayload(),
        body: method === 'GET' ? undefined : bodyText,
        timeoutMs: Number(timeoutMs),
        responseSchema: schemaText.trim() || undefined,
        projectId: isAuthenticated && selectedProjectId ? selectedProjectId : undefined,
        savedRequestId: isAuthenticated && loadedSavedId ? loadedSavedId : undefined,
      });

      setResponseData(data.result);
      setActiveResponseTab('body');
      if (data.historyItem) {
        setHistoryItems((prev) => [data.historyItem, ...prev]);
      }
    } catch (err) {
      setResponseData(null);
      setRequestError({
        message: err.message,
        status: err.status,
        errorType: err.errorType || 'request_error',
        durationMs: err.durationMs,
      });
      if (isAuthenticated) {
        loadProjectsAndSaved();
      }
    } finally {
      setSending(false);
    }
  };

  const handleSaveRequest = async (updateExisting = false) => {
    setLibraryError('');
    setLibraryBanner('');

    if (!selectedProjectId) {
      setLibraryError('Please select or create a project before saving.');
      return;
    }

    const trimmedName = saveName.trim();
    if (trimmedName.length < 2) {
      setLibraryError('Please enter a request name (at least 2 characters).');
      return;
    }

    setSavingRequest(true);
    const payload = {
      name: trimmedName,
      projectId: selectedProjectId,
      method,
      url: url.trim(),
      queryParams: queryParams
        .filter((r) => r.key.trim())
        .map((r) => ({ key: r.key.trim(), value: r.value, enabled: r.enabled })),
      headers: headers
        .filter((r) => r.key.trim())
        .map((r) => ({ key: r.key.trim(), value: r.value, enabled: r.enabled })),
      auth: buildAuthPayload(),
      body: method === 'GET' ? '' : bodyText,
    };

    try {
      if (updateExisting && loadedSavedId) {
        const res = await savedRequestsApi.update(loadedSavedId, payload);
        setSavedRequests((prev) =>
          prev.map((item) =>
            item.id === loadedSavedId ? res.savedRequest : item
          )
        );
        setLibraryBanner(
          `Updated "${res.savedRequest.name}" (secrets redacted).`
        );
      } else {
        const res = await savedRequestsApi.create(payload);
        setSavedRequests((prev) => [res.savedRequest, ...prev]);
        setLoadedSavedId(res.savedRequest.id);
        setLibraryBanner(
          `Saved "${res.savedRequest.name}" (secrets redacted).`
        );
      }
    } catch (err) {
      setLibraryError(err.message);
    } finally {
      setSavingRequest(false);
    }
  };

  const handleLoadSaved = (item) => {
    setMethod(item.method || 'GET');
    setUrl(item.url || '');
    setSaveName(item.name || '');
    setLoadedSavedId(item.id);
    if (item.project?.id) {
      setSelectedProjectId(item.project.id);
    }

    const loadedParams = (item.queryParams || []).map((p) =>
      makeRow(p.key, p.redacted ? '' : p.value, p.enabled)
    );
    setQueryParams(loadedParams.length > 0 ? loadedParams : [makeRow()]);

    const loadedHeaders = (item.headers || []).map((h) =>
      makeRow(h.key, h.redacted ? '' : h.value, h.enabled)
    );
    setHeaders(loadedHeaders.length > 0 ? loadedHeaders : [makeRow()]);

    const nextAuthType = item.auth?.type || 'none';
    setAuthType(nextAuthType);
    setBearerToken('');
    setBasicUsername('');
    setBasicPassword('');
    setApiKeyHeader(item.auth?.headerName || 'X-API-Key');
    setApiKeyValue('');

    setBodyText(item.bodyText || '');
    setRequestError(null);
    setLibraryError('');

    const hadRedactedHeaders = (item.headers || []).some((h) => h.redacted);
    if (item.auth?.hasSecret || hadRedactedHeaders) {
      setLibraryBanner(
        `Loaded "${item.name}". Secrets are never stored in plain text — please re-enter your auth credentials or redacted header values before sending.`
      );
    } else {
      setLibraryBanner(`Loaded "${item.name}" into the API Tester.`);
    }
  };

  const handleReplaySaved = async (item) => {
    handleLoadSaved(item);
    if (item.auth?.hasSecret) {
      setLibraryError(
        `Cannot auto-replay "${item.name}" because its auth secret was not stored. Enter the credential in Authorization and click Send.`
      );
      return;
    }

    setSending(true);
    setRequestError(null);
    try {
      const data = await savedRequestsApi.execute(item.id, {
        timeoutMs: Number(timeoutMs),
      });
      setResponseData(data.result);
      setActiveResponseTab('body');
      if (data.historyItem) {
        setHistoryItems((prev) => [data.historyItem, ...prev]);
      }
      setLibraryBanner(`Replayed "${item.name}" and logged to History.`);
    } catch (err) {
      setResponseData(null);
      setRequestError({
        message: err.message,
        status: err.status,
        errorType: err.errorType || 'request_error',
        durationMs: err.durationMs,
      });
      loadProjectsAndSaved();
    } finally {
      setSending(false);
    }
  };

  const handleRenameSaved = async (event, id) => {
    event.preventDefault();
    setLibraryError('');
    try {
      const res = await savedRequestsApi.update(id, { name: renameValue });
      setSavedRequests((prev) =>
        prev.map((item) => (item.id === id ? res.savedRequest : item))
      );
      if (loadedSavedId === id) {
        setSaveName(res.savedRequest.name);
      }
      setRenamingId(null);
      setRenameValue('');
      setLibraryBanner(`Renamed request to "${res.savedRequest.name}".`);
    } catch (err) {
      setLibraryError(err.message);
    }
  };

  const handleDeleteSaved = async (id) => {
    setLibraryError('');
    try {
      await savedRequestsApi.remove(id);
      setSavedRequests((prev) => prev.filter((item) => item.id !== id));
      if (loadedSavedId === id) {
        setLoadedSavedId(null);
      }
      setLibraryBanner('Saved request deleted.');
    } catch (err) {
      setLibraryError(err.message);
    }
  };

  const handleLoadFromHistory = (entry) => {
    setMethod(entry.method || 'GET');
    setUrl(entry.url || '');
    if (entry.project?.id) {
      setSelectedProjectId(entry.project.id);
    }
    setLoadedSavedId(entry.savedRequest || null);
    setSaveName(entry.savedRequestName || '');
    setLibraryBanner('Loaded URL and method from execution history.');
  };

  const handleDeleteHistory = async (id) => {
    setLibraryError('');
    try {
      await historyApi.remove(id);
      setHistoryItems((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setLibraryError(err.message);
    }
  };

  const handleClearHistory = async () => {
    setLibraryError('');
    try {
      await historyApi.clear({ projectId: historyProjectFilter });
      setHistoryItems([]);
      setLibraryBanner('Execution history cleared.');
    } catch (err) {
      setLibraryError(err.message);
    }
  };

  const formattedBody = responseData
    ? responseData.isJson
      ? JSON.stringify(responseData.body, null, 2)
      : String(responseData.body ?? '')
    : '';

  const handleCopyBody = async () => {
    if (!formattedBody) return;
    try {
      await navigator.clipboard.writeText(formattedBody);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="page-stack">
      <section className="card">
        <div className="card-header">
          <div>
            <h2>Manual API Request Tester</h2>
            <p className="muted-text">
              Requests execute safely through the Express backend with SSRF
              protection.
            </p>
          </div>
          <div className="timeout-control">
            <label htmlFor="tester-timeout">Timeout</label>
            <select
              id="tester-timeout"
              value={timeoutMs}
              onChange={(e) => setTimeoutMs(Number(e.target.value))}
            >
              <option value={3000}>3 sec</option>
              <option value={5000}>5 sec</option>
              <option value={10000}>10 sec</option>
              <option value={20000}>20 sec</option>
            </select>
          </div>
        </div>

        <div className="preset-bar" aria-label="Quick test examples">
          <span className="muted-text">Examples:</span>
          {PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => applyPreset(preset)}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSend} className="form-stack">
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
              type="text"
              aria-label="Request URL"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://jsonplaceholder.typicode.com/posts/1"
            />
            <button
              type="submit"
              className="btn btn-primary"
              disabled={sending}
            >
              {sending ? 'Sending...' : 'Send'}
            </button>
          </div>

          {isAuthenticated && (
            <div className="save-bar">
              <div className="form-group">
                <label htmlFor="save-project">Project</label>
                <select
                  id="save-project"
                  value={selectedProjectId}
                  onChange={(e) => setSelectedProjectId(e.target.value)}
                >
                  {projects.length === 0 ? (
                    <option value="">No projects yet — create one first</option>
                  ) : (
                    projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="save-name">Request Name</label>
                <input
                  id="save-name"
                  type="text"
                  value={saveName}
                  onChange={(e) => setSaveName(e.target.value)}
                  placeholder="e.g., Get Product List"
                />
              </div>
              <div className="button-row">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={savingRequest || projects.length === 0}
                  onClick={() => handleSaveRequest(false)}
                >
                  {savingRequest ? 'Saving...' : 'Save New'}
                </button>
                {loadedSavedId && (
                  <>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={savingRequest}
                      onClick={() => handleSaveRequest(true)}
                    >
                      Update Saved
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        setLoadedSavedId(null);
                        setSaveName('');
                      }}
                    >
                      Detach
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          <div className="tester-tabs" role="tablist">
            {[
              { id: 'params', label: 'Query Params' },
              { id: 'headers', label: 'Headers' },
              { id: 'auth', label: 'Authorization' },
              { id: 'body', label: 'JSON Body' },
              { id: 'schema', label: 'JSON Schema' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeRequestTab === tab.id}
                className={`tester-tab ${
                  activeRequestTab === tab.id ? 'tester-tab-active' : ''
                }`}
                onClick={() => setActiveRequestTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeRequestTab === 'params' && (
            <div className="kv-section">
              {queryParams.map((row, index) => (
                <div key={row.id} className="kv-row">
                  <input
                    type="checkbox"
                    aria-label={`Enable param ${index + 1}`}
                    checked={row.enabled}
                    onChange={(e) =>
                      updateRow(setQueryParams, row.id, 'enabled', e.target.checked)
                    }
                  />
                  <input
                    type="text"
                    aria-label={`Param key ${index + 1}`}
                    placeholder="Key (e.g., postId)"
                    value={row.key}
                    onChange={(e) =>
                      updateRow(setQueryParams, row.id, 'key', e.target.value)
                    }
                  />
                  <input
                    type="text"
                    aria-label={`Param value ${index + 1}`}
                    placeholder="Value (e.g., 1)"
                    value={row.value}
                    onChange={(e) =>
                      updateRow(setQueryParams, row.id, 'value', e.target.value)
                    }
                  />
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => removeRow(setQueryParams, row.id)}
                  >
                    Remove
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setQueryParams((prev) => [...prev, makeRow()])}
              >
                + Add Query Param
              </button>
            </div>
          )}

          {activeRequestTab === 'headers' && (
            <div className="kv-section">
              {headers.map((row, index) => (
                <div key={row.id} className="kv-row">
                  <input
                    type="checkbox"
                    aria-label={`Enable header ${index + 1}`}
                    checked={row.enabled}
                    onChange={(e) =>
                      updateRow(setHeaders, row.id, 'enabled', e.target.checked)
                    }
                  />
                  <input
                    type="text"
                    aria-label={`Header name ${index + 1}`}
                    placeholder="Header (e.g., Accept)"
                    value={row.key}
                    onChange={(e) =>
                      updateRow(setHeaders, row.id, 'key', e.target.value)
                    }
                  />
                  <input
                    type="text"
                    aria-label={`Header value ${index + 1}`}
                    placeholder="Value (e.g., application/json)"
                    value={row.value}
                    onChange={(e) =>
                      updateRow(setHeaders, row.id, 'value', e.target.value)
                    }
                  />
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => removeRow(setHeaders, row.id)}
                  >
                    Remove
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setHeaders((prev) => [...prev, makeRow()])}
              >
                + Add Header
              </button>
            </div>
          )}

          {activeRequestTab === 'auth' && (
            <div className="form-stack">
              <div className="form-group">
                <label htmlFor="auth-type">Authorization Type</label>
                <select
                  id="auth-type"
                  value={authType}
                  onChange={(e) => setAuthType(e.target.value)}
                >
                  <option value="none">None</option>
                  <option value="bearer">Bearer Token</option>
                  <option value="basic">Basic Auth</option>
                  <option value="apikey">API Key Header</option>
                </select>
              </div>

              {authType === 'bearer' && (
                <div className="form-group">
                  <label htmlFor="bearer-token">Bearer Token</label>
                  <input
                    id="bearer-token"
                    type="password"
                    placeholder="Paste token (sent server-side; never saved in plain text)"
                    value={bearerToken}
                    onChange={(e) => setBearerToken(e.target.value)}
                  />
                </div>
              )}

              {authType === 'basic' && (
                <div className="two-col-grid">
                  <div className="form-group">
                    <label htmlFor="basic-user">Username</label>
                    <input
                      id="basic-user"
                      type="text"
                      value={basicUsername}
                      onChange={(e) => setBasicUsername(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="basic-pass">Password</label>
                    <input
                      id="basic-pass"
                      type="password"
                      value={basicPassword}
                      onChange={(e) => setBasicPassword(e.target.value)}
                    />
                  </div>
                </div>
              )}

              {authType === 'apikey' && (
                <div className="two-col-grid">
                  <div className="form-group">
                    <label htmlFor="apikey-header">Header Name</label>
                    <input
                      id="apikey-header"
                      type="text"
                      value={apiKeyHeader}
                      onChange={(e) => setApiKeyHeader(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="apikey-value">API Key Value</label>
                    <input
                      id="apikey-value"
                      type="password"
                      value={apiKeyValue}
                      onChange={(e) => setApiKeyValue(e.target.value)}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {activeRequestTab === 'body' && (
            <div className="form-group">
              {method === 'GET' ? (
                <div className="info-banner">
                  GET requests do not send a JSON body. Switch method to POST,
                  PUT, or DELETE to send a JSON payload.
                </div>
              ) : (
                <>
                  <div className="card-header">
                    <label htmlFor="body-json">Request Body (JSON)</label>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={handleFormatJson}
                    >
                      Format JSON
                    </button>
                  </div>
                  <textarea
                    id="body-json"
                    rows={7}
                    value={bodyText}
                    onChange={(e) => setBodyText(e.target.value)}
                    placeholder='{ "key": "value" }'
                  />
                </>
              )}
            </div>
          )}

          {activeRequestTab === 'schema' && (
            <div className="form-group">
              <div className="card-header" style={{ marginBottom: 4 }}>
                <label htmlFor="tester-schema">
                  Response JSON Schema (Optional)
                </label>
                <div className="button-row">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setSchemaText(EXAMPLE_RESPONSE_SCHEMA)}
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
                id="tester-schema"
                rows={7}
                value={schemaText}
                onChange={(e) => setSchemaText(e.target.value)}
                placeholder='{ "type": "object", "required": ["id"], "properties": { "id": { "type": "number" } } }'
              />
            </div>
          )}
        </form>
      </section>

      <section className="card">
        <div className="card-header">
          <h2>Response</h2>
          {responseData && (
            <div className="inline-badges">
              <span
                className={`badge ${
                  responseData.isSuccessStatus
                    ? 'badge-success'
                    : responseData.status >= 300 && responseData.status < 400
                      ? 'badge-warning'
                      : 'badge-danger'
                }`}
              >
                {responseData.status} {responseData.statusText}
              </span>
              <span className="badge badge-neutral">
                Time: {responseData.durationMs} ms
              </span>
              <span className="badge badge-neutral">
                Size: {formatBytes(responseData.sizeBytes)}
              </span>
              <span className="badge badge-neutral">
                {responseData.isJson ? 'JSON' : 'Plain Text'}
              </span>
              {responseData.schemaValidation?.checked && (
                <span
                  className={`badge ${
                    responseData.schemaValidation.valid
                      ? 'badge-success'
                      : 'badge-danger'
                  }`}
                >
                  {responseData.schemaValidation.valid
                    ? 'Schema: Pass'
                    : 'Schema: Mismatch'}
                </span>
              )}
            </div>
          )}
        </div>

        {requestError && (
          <div className="error-banner">
            <strong>Request Error ({requestError.errorType}):</strong>{' '}
            {requestError.message}
            {requestError.durationMs !== undefined &&
              requestError.durationMs !== null && (
                <span> ({requestError.durationMs} ms)</span>
              )}
          </div>
        )}

        {!responseData && !requestError && (
          <p className="muted-text">
            Enter a URL above (or choose an example) and click{' '}
            <strong>Send</strong> to view live status, headers, response time,
            and body.
          </p>
        )}

        {responseData && (
          <div className="form-stack">
            <div
              className={
                responseData.isSuccessStatus
                  ? 'success-banner'
                  : 'error-banner'
              }
            >
              <strong>
                {responseData.isSuccessStatus
                  ? 'Success Response:'
                  : 'Non-2xx Error Response:'}
              </strong>{' '}
              <code>{responseData.method}</code>{' '}
              <span className="mono-cell">{responseData.finalUrl}</span>
            </div>

            {responseData.schemaValidation?.checked && (
              <div
                className={
                  responseData.schemaValidation.valid
                    ? 'success-banner'
                    : 'error-banner'
                }
              >
                <strong>
                  {responseData.schemaValidation.valid
                    ? 'JSON Schema Validation Passed:'
                    : 'JSON Schema Validation Failed:'}
                </strong>{' '}
                {responseData.schemaValidation.valid ? (
                  <span>{responseData.schemaValidation.summary}</span>
                ) : (
                  <ul style={{ margin: '6px 0 0 18px', padding: 0 }}>
                    {(responseData.schemaValidation.errors || []).map(
                      (errMsg, idx) => (
                        <li key={idx}>{errMsg}</li>
                      )
                    )}
                  </ul>
                )}
              </div>
            )}

            <div className="card-header">
              <div className="tester-tabs" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeResponseTab === 'body'}
                  className={`tester-tab ${
                    activeResponseTab === 'body' ? 'tester-tab-active' : ''
                  }`}
                  onClick={() => setActiveResponseTab('body')}
                >
                  Response Body
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeResponseTab === 'headers'}
                  className={`tester-tab ${
                    activeResponseTab === 'headers' ? 'tester-tab-active' : ''
                  }`}
                  onClick={() => setActiveResponseTab('headers')}
                >
                  Response Headers (
                  {Object.keys(responseData.headers || {}).length})
                </button>
              </div>

              {activeResponseTab === 'body' && formattedBody && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleCopyBody}
                >
                  {copied ? 'Copied!' : 'Copy Body'}
                </button>
              )}
            </div>

            {activeResponseTab === 'body' ? (
              <pre className="code-block">
                {formattedBody || '(Empty response body)'}
              </pre>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Header</th>
                      <th>Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(responseData.headers || {}).map(
                      ([key, val]) => (
                        <tr key={key}>
                          <td className="mono-cell">{key}</td>
                          <td className="mono-cell">
                            {Array.isArray(val) ? val.join(', ') : String(val)}
                          </td>
                        </tr>
                      )
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </section>

      {!isAuthenticated ? (
        <section className="info-banner">
          <strong>Saved Requests & History:</strong>{' '}
          <Link to="/login">Sign in</Link> or{' '}
          <Link to="/register">create an account</Link> to save reusable
          requests to projects and review execution history (auth secrets are
          redacted automatically).
        </section>
      ) : (
        <section className="card">
          <div className="card-header">
            <div className="tester-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={libraryTab === 'saved'}
                className={`tester-tab ${
                  libraryTab === 'saved' ? 'tester-tab-active' : ''
                }`}
                onClick={() => setLibraryTab('saved')}
              >
                Saved Requests ({savedRequests.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={libraryTab === 'history'}
                className={`tester-tab ${
                  libraryTab === 'history' ? 'tester-tab-active' : ''
                }`}
                onClick={() => setLibraryTab('history')}
              >
                Execution History ({historyItems.length})
              </button>
            </div>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={loadProjectsAndSaved}
              disabled={loadingLibrary}
            >
              {loadingLibrary ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>

          {libraryError && <div className="error-banner">{libraryError}</div>}
          {libraryBanner && (
            <div className="success-banner">{libraryBanner}</div>
          )}

          {projects.length === 0 && (
            <div className="info-banner" style={{ marginBottom: 14 }}>
              You do not have any projects yet.{' '}
              <Link to="/projects">Create a project</Link> first to organize
              saved requests.
            </div>
          )}

          {libraryTab === 'saved' ? (
            <div className="form-stack">
              <div className="filter-bar">
                <input
                  type="text"
                  aria-label="Search saved requests"
                  placeholder="Search saved requests by name or URL..."
                  value={savedSearch}
                  onChange={(e) => setSavedSearch(e.target.value)}
                />
                <select
                  aria-label="Filter saved requests by project"
                  value={savedProjectFilter}
                  onChange={(e) => setSavedProjectFilter(e.target.value)}
                >
                  <option value="">All Projects</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              {savedRequests.length === 0 ? (
                <p className="muted-text">
                  No saved requests found. Enter a name above and click{' '}
                  <strong>Save New</strong>.
                </p>
              ) : (
                <div className="list-stack">
                  {savedRequests.map((item) => (
                    <div key={item.id} className="list-item-box">
                      {renamingId === item.id ? (
                        <form
                          onSubmit={(e) => handleRenameSaved(e, item.id)}
                          className="inline-form"
                        >
                          <div className="form-group">
                            <label htmlFor={`rename-${item.id}`}>
                              New Name
                            </label>
                            <input
                              id={`rename-${item.id}`}
                              type="text"
                              value={renameValue}
                              onChange={(e) => setRenameValue(e.target.value)}
                              minLength={2}
                              required
                            />
                          </div>
                          <div className="button-row">
                            <button
                              type="submit"
                              className="btn btn-primary btn-sm"
                            >
                              Save Name
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => setRenamingId(null)}
                            >
                              Cancel
                            </button>
                          </div>
                        </form>
                      ) : (
                        <>
                          <div className="list-item-top">
                            <div>
                              <strong>{item.name}</strong>{' '}
                              <span className="method-pill">{item.method}</span>
                            </div>
                            <div className="inline-badges">
                              {item.project?.name && (
                                <span className="badge badge-neutral">
                                  {item.project.name}
                                </span>
                              )}
                              {item.auth?.hasSecret && (
                                <span className="badge badge-warning">
                                  Auth Redacted
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="mono-cell muted-text">{item.url}</div>
                          <div className="project-actions">
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => handleLoadSaved(item)}
                            >
                              Load
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => handleReplaySaved(item)}
                            >
                              Replay
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => {
                                setRenamingId(item.id);
                                setRenameValue(item.name);
                              }}
                            >
                              Rename
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDeleteSaved(item.id)}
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
            </div>
          ) : (
            <div className="form-stack">
              <div className="filter-bar">
                <input
                  type="text"
                  aria-label="Search history"
                  placeholder="Search history by URL, request name, or response..."
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                />
                <select
                  aria-label="Filter history by method"
                  value={historyMethodFilter}
                  onChange={(e) => setHistoryMethodFilter(e.target.value)}
                >
                  <option value="">All Methods</option>
                  <option value="GET">GET</option>
                  <option value="POST">POST</option>
                  <option value="PUT">PUT</option>
                  <option value="DELETE">DELETE</option>
                </select>
                <select
                  aria-label="Filter history by outcome"
                  value={historyStatusFilter}
                  onChange={(e) => setHistoryStatusFilter(e.target.value)}
                >
                  <option value="">All Outcomes</option>
                  <option value="success">2xx Success</option>
                  <option value="error">Errors / Non-2xx</option>
                </select>
                <select
                  aria-label="Filter history by project"
                  value={historyProjectFilter}
                  onChange={(e) => setHistoryProjectFilter(e.target.value)}
                >
                  <option value="">All Projects</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                {historyItems.length > 0 && (
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={handleClearHistory}
                  >
                    Clear All
                  </button>
                )}
              </div>

              {historyItems.length === 0 ? (
                <p className="muted-text">
                  No execution history matches your filters yet. Send a request
                  above to record it here.
                </p>
              ) : (
                <div className="list-stack">
                  {historyItems.map((entry) => (
                    <div key={entry.id} className="list-item-box">
                      <div className="list-item-top">
                        <div>
                          <span className="method-pill">{entry.method}</span>{' '}
                          <span className="mono-cell">{entry.url}</span>
                        </div>
                        <div className="inline-badges">
                          {entry.savedRequestName && (
                            <span className="badge badge-neutral">
                              {entry.savedRequestName}
                            </span>
                          )}
                          {entry.project?.name && (
                            <span className="badge badge-neutral">
                              {entry.project.name}
                            </span>
                          )}
                          <span
                            className={`badge ${
                              entry.isSuccess ? 'badge-success' : 'badge-danger'
                            }`}
                          >
                            {entry.status
                              ? `${entry.status} ${entry.statusText}`
                              : entry.errorType || 'Error'}
                          </span>
                          <span className="badge badge-neutral">
                            {entry.durationMs} ms
                          </span>
                          {entry.schemaValidation?.checked && (
                            <span
                              className={`badge ${
                                entry.schemaValidation.valid
                                  ? 'badge-success'
                                  : 'badge-danger'
                              }`}
                            >
                              {entry.schemaValidation.valid
                                ? 'Schema Pass'
                                : 'Schema Mismatch'}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="muted-text">
                        {new Date(entry.executedAt).toLocaleString()}
                      </div>

                      {(entry.responseExcerpt || entry.errorMessage) && (
                        <div className="history-excerpt mono-cell">
                          {entry.errorMessage || entry.responseExcerpt}
                        </div>
                      )}

                      <div className="project-actions">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleLoadFromHistory(entry)}
                        >
                          Load URL into Tester
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDeleteHistory(entry.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
