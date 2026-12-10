import '../src/config/env';
import { ROLES } from '../src/constants';
import { prisma } from '../src/db/prisma';
import { hashPassword } from '../src/utils/password';

const DAY = 24 * 60 * 60 * 1000;

function inDays(days: number): Date {
  return new Date(Date.now() + days * DAY);
}

async function main(): Promise<void> {
  const adminEmail = (process.env.ADMIN_EMAIL ?? 'admin@evently.test').toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD ?? 'Admin123!';
  const adminName = process.env.ADMIN_NAME ?? 'Admin User';

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: { role: ROLES.ADMIN },
    create: {
      name: adminName,
      email: adminEmail,
      password: await hashPassword(adminPassword),
      role: ROLES.ADMIN,
    },
  });

  const demoEmail = 'demo@evently.test';
  const demo = await prisma.user.upsert({
    where: { email: demoEmail },
    update: {},
    create: {
      name: 'Demo Attendee',
      email: demoEmail,
      password: await hashPassword('Demo123!'),
      role: ROLES.USER,
    },
  });

  const events = [
    {
      code: 'AURORA-2026',
      name: 'Aurora Live',
      venue: 'Skyline Amphitheatre',
      category: 'concert',
      dateTime: inDays(14),
      ticketPrice: 89.5,
      seatsAvailable: 250,
    },
    {
      code: 'DEVWORLD-2026',
      name: 'DevWorld Conference',
      venue: 'Metro Convention Centre',
      category: 'conference',
      dateTime: inDays(30),
      ticketPrice: 349,
      seatsAvailable: 500,
    },
    {
      code: 'DERBY-FINALS',
      name: 'City Derby Finals',
      venue: 'National Stadium',
      category: 'sports',
      dateTime: inDays(7),
      ticketPrice: 65,
      seatsAvailable: 800,
    },
    {
      code: 'BARD-NIGHT',
      name: 'Shakespeare Under the Stars',
      venue: 'Riverside Open Theatre',
      category: 'theatre',
      dateTime: inDays(10),
      ticketPrice: 45,
      seatsAvailable: 180,
    },
    {
      code: 'FILM-SCORE',
      name: 'Indie Film Score Night',
      venue: 'Grand Hall',
      category: 'concert',
      dateTime: inDays(21),
      ticketPrice: 55,
      seatsAvailable: 150,
    },
    {
      code: 'SOLD-OUT-SHOW',
      name: 'Midnight Comedy Special',
      venue: 'Laugh Factory',
      category: 'theatre',
      dateTime: inDays(5),
      ticketPrice: 40,
      seatsAvailable: 0,
    },
    {
      code: 'WINTER-GALA-2025',
      name: 'Winter Gala (Past)',
      venue: 'Historic Ballroom',
      category: 'concert',
      dateTime: inDays(-30),
      ticketPrice: 120,
      seatsAvailable: 100,
    },
  ];

  for (const event of events) {
    await prisma.event.upsert({
      where: { code: event.code },
      update: {},
      create: event,
    });
  }

  // Give the demo user one upcoming booking so "My Bookings" is populated.
  const aurora = await prisma.event.findUnique({ where: { code: 'AURORA-2026' } });
  if (aurora) {
    const existingBooking = await prisma.booking.findFirst({
      where: { userId: demo.id, eventId: aurora.id, status: 'CONFIRMED' },
    });
    if (!existingBooking) {
      await prisma.booking.create({
        data: {
          userId: demo.id,
          eventId: aurora.id,
          tickets: 2,
          totalPrice: Math.round(aurora.ticketPrice * 2 * 100) / 100,
          status: 'CONFIRMED',
        },
      });
      await prisma.event.update({
        where: { id: aurora.id },
        data: { seatsAvailable: { decrement: 2 } },
      });
    }
  }

  // eslint-disable-next-line no-console
  console.log('Seed complete:');
  // eslint-disable-next-line no-console
  console.log(`  Admin:  ${admin.email} / ${adminPassword}`);
  // eslint-disable-next-line no-console
  console.log(`  Demo:   ${demoEmail} / Demo123!`);
}

main()
  .catch((error) => {
    // eslint-disable-next-line no-console
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
