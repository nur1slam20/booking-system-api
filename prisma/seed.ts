import 'dotenv/config';
import { BookingStatus, UserRole, PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const users = [
    {
      email: 'admin@example.com',
      passwordHash:
        '8c72177efd628a76db13dc9220643b6f:173dd7ab40bc28928adcb454d9d0cb27a57f0a8b7aca6c882512029c9b8a4a14d43cab2db57cd7e576613a6cb57eb73790f7804d83967de4dd747d8de015639d',
      role: UserRole.ADMIN,
    },
    {
      email: 'user@example.com',
      passwordHash:
        '0a735431ff3502605745c668fbd4eb55:17fa8c35b7ece24380f7a367d0aa7271b555d0ad8cadfe419e9d62999b9502cc8356ea952e4ad0bd6dcf1ef1c0d4ce6a2d9ef9b6c12fe3f0e6f1372337e512c0',
      role: UserRole.USER,
    },
  ];

  const rooms = [
    { name: 'Small Meeting Room', capacity: 4 },
    { name: 'Conference Room', capacity: 10 },
    { name: 'Focus Room', capacity: 2 },
  ];

  for (const user of users) {
    const existingUser = await prisma.user.findUnique({
      where: { email: user.email },
    });

    if (existingUser) {
      await prisma.user.update({
        where: { id: existingUser.id },
        data: {
          role: user.role,
          passwordHash: user.passwordHash,
        },
      });
      continue;
    }

    await prisma.user.create({ data: user });
  }

  for (const room of rooms) {
    const existingRoom = await prisma.room.findFirst({
      where: { name: room.name },
    });

    if (existingRoom) {
      await prisma.room.update({
        where: { id: existingRoom.id },
        data: { capacity: room.capacity },
      });
      continue;
    }

    await prisma.room.create({ data: room });
  }

  const seededUser = await prisma.user.findUnique({
    where: { email: 'user@example.com' },
  });
  const conferenceRoom = await prisma.room.findFirst({
    where: { name: 'Conference Room' },
  });

  if (seededUser && conferenceRoom) {
    const bookingStart = new Date('2026-04-20T09:00:00.000Z');
    const bookingEnd = new Date('2026-04-20T10:00:00.000Z');

    const existingBooking = await prisma.booking.findFirst({
      where: {
        userId: seededUser.id,
        roomId: conferenceRoom.id,
        startAt: bookingStart,
        endAt: bookingEnd,
      },
    });

    if (!existingBooking) {
      await prisma.booking.create({
        data: {
          userId: seededUser.id,
          roomId: conferenceRoom.id,
          startAt: bookingStart,
          endAt: bookingEnd,
          status: BookingStatus.CONFIRMED,
        },
      });
    }
  }
}

main()
  .catch(async (error) => {
    console.error('Seed failed', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
