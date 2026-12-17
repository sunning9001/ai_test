import { makeAdmin, makeEvent, makeRegistration, makeUser, prisma, resetDb } from './helpers';

beforeEach(async () => {
  await resetDb();
});

afterAll(async () => {
  await prisma.$disconnect();
});

it('建 Event 后能取回,并关联到 Admin 与 Registration', async () => {
  const admin = await makeAdmin();
  const event = await makeEvent(admin.id);
  const user = await makeUser();
  await makeRegistration(event.id, user.id);

  const found = await prisma.event.findMany({ include: { registrations: true } });
  expect(found).toHaveLength(1);
  expect(found[0].title).toBe('本期共读');
  expect(found[0].registrations).toHaveLength(1);
});
