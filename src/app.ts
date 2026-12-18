import express from 'express';
import { uploadDir } from './services/file';
import { requireAdmin, requireAuth } from './auth';
import { asyncHandler, errorHandler } from './errors';
import { prisma } from './prisma';
import { authRouter } from './routes/auth';
import { eventsRouter } from './routes/events';
import { registrationsRouter } from './routes/registrations';
import { ticketsRouter } from './routes/tickets';
import { reviewsRouter, uploadRouter } from './routes/reviews';
import { adminRouter } from './routes/admin';

export const app = express();

app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  next();
});

app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRouter);
app.use('/api/events', eventsRouter);
app.use('/api/events', reviewsRouter);
app.use('/api/registrations', registrationsRouter);
app.use('/api/tickets', ticketsRouter);
app.use('/api/upload', uploadRouter);
app.use('/api/admin', adminRouter);
app.use('/uploads', express.static(uploadDir));

app.get('/api/me/registrations', requireAuth, asyncHandler(async (req, res) => {
  const list = await prisma.registration.findMany({
    where: { userId: req.user!.sub },
    orderBy: { createdAt: 'desc' },
  });
  res.json(list);
}));

app.get('/api/admin/ping', requireAdmin, (_req, res) => {
  res.json({ ok: true });
});

app.use(errorHandler);
