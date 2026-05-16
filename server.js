require('dotenv').config();
const express  = require('express');
const mongoose = require('mongoose');

const app  = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static('public'));

mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => {
    console.log('Connected to MongoDB');
    seedIfEmpty();
  })
  .catch((err) => console.error('MongoDB connection error:', err));

// ── Schema & model ───────────────────────────────────────────────
const runSchema = new mongoose.Schema({
  date:    { type: String, required: true },
  miles:   { type: Number, required: true },
  runType: { type: String, enum: ['easy', 'medium', 'hard'], required: true },
  notes:   { type: String, default: '' },
}, { timestamps: true });

const Run = mongoose.model('Run', runSchema);

// Shared helper — avoids duplicating body extraction in POST and PUT
function buildPayload({ date, miles, runType, notes }) {
  return { date, miles: Number(miles), runType, notes: notes || '' };
}

// Insert example runs on first startup so the UI is not empty
async function seedIfEmpty() {
  const count = await Run.countDocuments();
  if (count > 0) return;
  await Run.insertMany([
    { date: '2026-05-16', miles: 5.2,  runType: 'easy',   notes: 'Great morning run!' },
    { date: '2026-05-15', miles: 8.0,  runType: 'hard',   notes: 'Track workout, pushed hard' },
    { date: '2026-05-14', miles: 12.5, runType: 'medium', notes: 'Steady long run' },
    { date: '2026-05-13', miles: 3.1,  runType: 'easy',   notes: 'Easy recovery jog' },
    { date: '2026-05-12', miles: 6.2,  runType: 'medium', notes: '' },
  ]);
  console.log('Seeded starter runs');
}

// ── CRUD Routes ──────────────────────────────────────────────────

// Read – GET all runs
app.get('/api/runs', async (_req, res) => {
  try {
    const runs = await Run.find().sort({ date: -1 });
    res.json(runs);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch runs' });
  }
});

// Create – POST a new run
app.post('/api/runs', async (req, res) => {
  try {
    const { date, miles, runType } = req.body;
    if (!date || !miles || !runType) {
      return res.status(400).json({ error: 'date, miles, and runType are required' });
    }
    const run = await Run.create(buildPayload(req.body));
    res.status(201).json(run);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create run' });
  }
});

// Update – PUT an existing run
app.put('/api/runs/:id', async (req, res) => {
  try {
    const { date, miles, runType } = req.body;
    if (!date || !miles || !runType) {
      return res.status(400).json({ error: 'date, miles, and runType are required' });
    }
    const run = await Run.findByIdAndUpdate(
      req.params.id,
      buildPayload(req.body),
      { new: true, runValidators: true }
    );
    if (!run) return res.status(404).json({ error: 'Run not found' });
    res.json(run);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update run' });
  }
});

// Delete – DELETE a run
app.delete('/api/runs/:id', async (req, res) => {
  try {
    const run = await Run.findByIdAndDelete(req.params.id);
    if (!run) return res.status(404).json({ error: 'Run not found' });
    res.json({ message: 'Run deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete run' });
  }
});

app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
