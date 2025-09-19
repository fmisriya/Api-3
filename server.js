// server.js
const express = require('express');
const fs = require('fs').promises;
const path = require('path');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'events.json');

async function ensureDataFile() {
  try {
    await fs.access(DATA_FILE);
  } catch (err) {
    // create directory + empty array file if not exists
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(DATA_FILE, '[]', 'utf8');
  }
}

async function readEvents() {
  await ensureDataFile();
  const content = await fs.readFile(DATA_FILE, 'utf8');
  return JSON.parse(content || '[]');
}

async function writeEvents(events) {
  await fs.writeFile(DATA_FILE, JSON.stringify(events, null, 2), 'utf8');
}

/* Routes */

// Health check
app.get('/health', (req, res) => res.json({ status: 'ok' }));

// List events
app.get('/api/events', async (req, res) => {
  try {
    const events = await readEvents();
    res.json(events);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to read events' });
  }
});

// Create event
app.post('/api/events', async (req, res) => {
  try {
    const { title, date, description } = req.body;
    if (!title || typeof title !== 'string') {
      return res.status(400).json({ error: 'title (string) is required' });
    }
    const events = await readEvents();
    const id = events.length ? events[events.length - 1].id + 1 : 1;
    const newEvent = { id, title, date: date || null, description: description || '' };
    events.push(newEvent);
    await writeEvents(events);
    res.status(201).json(newEvent);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create event' });
  }
});

// Get single event
app.get('/api/events/:id', async (req, res) => {
  try {
    const events = await readEvents();
    const event = events.find(e => e.id === Number(req.params.id));
    if (!event) return res.status(404).json({ error: 'Event not found' });
    res.json(event);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to get event' });
  }
});

// Update event
app.put('/api/events/:id', async (req, res) => {
  try {
    const events = await readEvents();
    const idx = events.findIndex(e => e.id === Number(req.params.id));
    if (idx === -1) return res.status(404).json({ error: 'Event not found' });
    const { title, date, description } = req.body;
    if (title !== undefined && typeof title !== 'string') return res.status(400).json({ error: 'title must be a string' });
    events[idx] = { ...events[idx], ...(title !== undefined && { title }), ...(date !== undefined && { date }), ...(description !== undefined && { description }) };
    await writeEvents(events);
    res.json(events[idx]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update event' });
  }
});

// Delete
app.delete('/api/events/:id', async (req, res) => {
  try {
    const events = await readEvents();
    const filtered = events.filter(e => e.id !== Number(req.params.id));
    if (filtered.length === events.length) return res.status(404).json({ error: 'Event not found' });
    await writeEvents(filtered);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete event' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server listening on ${PORT}`));
