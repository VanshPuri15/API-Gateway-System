import 'dotenv/config';
import express from 'express';
import axios from 'axios';

const app = express();

const SERVICES = {
  users: process.env.USERS_SERVICE_URL,
  orders: process.env.ORDERS_SERVICE_URL,
};

const API_KEYS = JSON.parse(process.env.API_KEYS);

// 1. Logging
app.use((req, res, next) => {
  res.on('finish', () => {
    console.log(
      `${new Date().toISOString()} ${req.method} ${req.url} -> ${res.statusCode}`
    );
  });
  next();
});

// 2. Authentication
app.use((req, res, next) => {
  const user = API_KEYS[req.headers['x-api-key']];
  if (!user) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  req.user = user;
  next();
});

// 3. Rate limiting: 5 requests per 60 seconds per user
const hits = {};
app.use((req, res, next) => {
  const now = Date.now();
  const rec = hits[req.user];

  if (!rec || now - rec.start > 60000) {
    hits[req.user] = { count: 1, start: now };
    return next();
  }

  rec.count++;
  if (rec.count > 5) {
    return res.status(429).json({ error: 'Too many requests' });
  }
  next();
});

// 4. Routing and 5. Error handling
app.use('/api/:service', async (req, res) => {
  const target = SERVICES[req.params.service];
  if (!target) {
    return res.status(404).json({ error: 'Unknown service' });
  }

  try {
    const r = await axios({
      method: req.method,
      url: target + req.url,
      timeout: 3000,
      validateStatus: () => true,
    });
    res.status(r.status).json(r.data);
  } catch (err) {
    res.status(503).json({ error: 'Service unavailable' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`gateway running on ${PORT}`));