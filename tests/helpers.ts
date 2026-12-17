process.env.DATABASE_URL = process.env.TEST_DATABASE_URL || 'file:./test.db';

import { prisma } from '../src/prisma';

export { prisma };

export async function resetDb(): Promise<void> {
  await prisma.checkin.deleteMany();
  await prisma.ticketRedemption.deleteMany();
  await prisma.review.deleteMany();
  await prisma.registration.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();
  await prisma.admin.deleteMany();
}

export function makeAdmin(username = 'admin') {
  return prisma.admin.create({
    data: { username, passwordHash: 'hashed' },
  });
}

export function makeUser(openid = `openid-${Math.random().toString(36).slice(2)}`) {
  return prisma.user.create({
    data: { openid, name: '书友', phone: '13800000000' },
  });
}

export function makeEvent(createdById: string, overrides: Record<string, unknown> = {}) {
  const now = new Date();
  const end = new Date(now.getTime() + 14 * 24 * 3600 * 1000);
  return prisma.event.create({
    data: {
      title: '本期共读',
      description: '读书会活动',
      location: '无锡',
      checkinStart: now,
      checkinEnd: end,
      eventDate: end,
      createdById,
      ...overrides,
    },
  });
}

export async function makeRegistration(eventId: string, userId: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  return prisma.registration.create({
    data: { eventId, userId, name: user.name, phone: user.phone },
  });
}
