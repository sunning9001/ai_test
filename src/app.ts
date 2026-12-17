import express from 'express';
import { requireAdmin } from './auth';
import { errorHandler } from './errors';
import { authRouter } from './routes/auth';
import { eventsRouter } from './routes/events';

export const app = express();

app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRouter);
app.use('/api/events', eventsRouter);

app.get('/api/admin/ping', requireAdmin, (_req, res) => {
  res.json({ ok: true });
});

app.use(errorHandler);
