const RUN_TYPES = {
  easy:   { label: 'Easy',   color: '#16a34a' },
  medium: { label: 'Medium', color: '#ea580c' },
  hard:   { label: 'Hard',   color: '#dc2626' },
};

const EMPTY_FORM = { date: '', miles: '', runType: 'easy', notes: '' };

// Format "YYYY-MM-DD" → "Mon, May 16"
function formatDate(dateStr) {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric',
  });
}

async function apiFetch(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Request failed');
  }
  return res.json();
}

function RunForm({ editingRun, onSave, onCancel }) {
  const [form, setForm]   = React.useState(editingRun || EMPTY_FORM);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    setForm(editingRun || EMPTY_FORM);
    setError('');
  }, [editingRun]);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      await onSave(form);
      setForm(EMPTY_FORM);
    } catch (err) {
      setError(err.message);
    }
  }

  const isEditing = !!editingRun;

  return (
    <section className="form-section">
      <h2>{isEditing ? 'Edit Run' : 'Add a Run'}</h2>

      <form onSubmit={handleSubmit}>
        <div className="form-row">

          <div className="form-group">
            <label htmlFor="date">Date</label>
            <input
              type="date" id="date" name="date"
              value={form.date} onChange={handleChange} required
            />
          </div>

          <div className="form-group">
            <label htmlFor="miles">Miles</label>
            <input
              type="number" id="miles" name="miles"
              value={form.miles} onChange={handleChange}
              placeholder="e.g. 3.1" step="0.1" min="0.1" required
            />
          </div>

          <div className="form-group">
            <label htmlFor="runType">Type</label>
            <select id="runType" name="runType" value={form.runType} onChange={handleChange}>
              {Object.entries(RUN_TYPES).map(([key, { label }]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </div>

        </div>

        <div className="form-group">
          <label htmlFor="notes">Notes (optional)</label>
          <input
            type="text" id="notes" name="notes"
            value={form.notes} onChange={handleChange}
            placeholder="How did it go?"
          />
        </div>

        {error && <p className="error-msg">{error}</p>}

        <div className="form-actions">
          <button type="submit" className="btn-primary">
            {isEditing ? 'Save Changes' : 'Add Run'}
          </button>
          {isEditing && (
            <button type="button" className="btn-secondary" onClick={onCancel}>
              Cancel
            </button>
          )}
        </div>
      </form>
    </section>
  );
}

function RunCard({ run, onEdit, onDelete }) {
  const type = RUN_TYPES[run.runType] || RUN_TYPES.easy;

  return (
    <div className="run-card" style={{ borderLeftColor: type.color }}>
      <span className="run-type" style={{ color: type.color }}>{type.label}</span>
      <span className="run-date">{formatDate(run.date)}</span>
      <span className="run-miles">{run.miles} mi</span>
      <span className="run-notes">{run.notes || '—'}</span>
      <div className="run-actions">
        <button className="btn-edit"   onClick={() => onEdit(run)}>Edit</button>
        <button className="btn-delete" onClick={() => onDelete(run._id)}>Delete</button>
      </div>
    </div>
  );
}

function RunList({ runs, onEdit, onDelete }) {
  if (runs.length === 0) {
    return <p className="empty-state">No runs yet. Add one above!</p>;
  }

  const sorted = [...runs].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="run-list">
      <div className="run-list-header">
        <span>Type</span>
        <span>Date</span>
        <span>Miles</span>
        <span>Notes</span>
        <span></span>
      </div>
      {sorted.map((run) => (
        <RunCard key={run._id} run={run} onEdit={onEdit} onDelete={onDelete} />
      ))}
    </div>
  );
}

function App() {
  const [runs, setRuns]             = React.useState([]);
  const [editingRun, setEditingRun] = React.useState(null);
  const [loading, setLoading]       = React.useState(true);

  React.useEffect(() => {
    const controller = new AbortController();
    apiFetch('/api/runs', { signal: controller.signal })
      .then(setRuns)
      .catch((err) => { if (err.name !== 'AbortError') console.error(err); })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  async function handleSave(formData) {
    const payload = {
      date:    formData.date,
      miles:   Number(formData.miles),
      runType: formData.runType,
      notes:   formData.notes,
    };

    if (editingRun) {
      const updated = await apiFetch(`/api/runs/${editingRun._id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      setRuns((prev) => prev.map((r) => (r._id === updated._id ? updated : r)));
      setEditingRun(null);
    } else {
      const created = await apiFetch('/api/runs', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setRuns((prev) => [created, ...prev]);
    }
  }

  async function handleDelete(id) {
    if (!confirm('Delete this run?')) return;
    await apiFetch(`/api/runs/${id}`, { method: 'DELETE' });
    setRuns((prev) => prev.filter((r) => r._id !== id));
  }

  function handleEdit(run) {
    setEditingRun(run);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div className="container">

      <header className="app-header">
        <h1>Running Streak Tracker</h1>
      </header>

      {loading ? (
        <p className="loading">Loading...</p>
      ) : (
        <>
          <RunForm
            editingRun={editingRun}
            onSave={handleSave}
            onCancel={() => setEditingRun(null)}
          />

          <section className="list-section">
            <h2>Run Log</h2>
            <RunList runs={runs} onEdit={handleEdit} onDelete={handleDelete} />
          </section>
        </>
      )}

    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);
