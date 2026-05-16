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

const runSchema = new mongoose.Schema({
  date:    { type: String, required: true },
  miles:   { type: Number, required: true },
  runType: { type: String, enum: ['easy', 'medium', 'hard'], required: true },
  notes:   { type: String, default: '' },
}, { timestamps: true });

const Run = mongoose.model('Run', runSchema);

function buildPayload({ date, miles, runType, notes }) {
  return { date, miles: Number(miles), runType, notes: notes || '' };
}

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
