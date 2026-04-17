import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BookingStatus, Prisma, UserRole } from '@prisma/client';
import { AuthenticatedUser } from '../auth/types/authenticated-user.type';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { FindBookingsQueryDto } from './dto/find-bookings-query.dto';

type BookingWithRelations = Prisma.BookingGetPayload<{
  include: {
    user: {
      select: {
        id: true;
        email: true;
        role: true;
      };
    };
    room: true;
  };
}>;

type PaginatedBookings = {
  items: BookingWithRelations[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
};

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    createBookingDto: CreateBookingDto,
    currentUser: AuthenticatedUser,
  ): Promise<BookingWithRelations> {
    const startAt = new Date(createBookingDto.startAt);
    const endAt = new Date(createBookingDto.endAt);

    this.validateTimeRange(startAt, endAt);
    this.ensureCanCreateBookingForUser(createBookingDto.userId, currentUser);

    await this.ensureUserExists(createBookingDto.userId);
    await this.ensureRoomExists(createBookingDto.roomId);
    await this.ensureRoomIsAvailable(
      createBookingDto.roomId,
      startAt,
      endAt,
    );

    return this.prisma.booking.create({
      data: {
        userId: createBookingDto.userId,
        roomId: createBookingDto.roomId,
        startAt,
        endAt,
        status:
          currentUser.role === UserRole.ADMIN
            ? (createBookingDto.status ?? BookingStatus.PENDING)
            : BookingStatus.PENDING,
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            role: true,
          },
        },
        room: true,
      },
    });
  }

  async findAll(
    currentUser: AuthenticatedUser,
    query: FindBookingsQueryDto,
  ): Promise<PaginatedBookings> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const skip = (page - 1) * limit;

    const where: Prisma.BookingWhereInput = {
      ...(currentUser.role === UserRole.ADMIN
        ? {}
        : {
            userId: currentUser.sub,
          }),
      ...(query.status
        ? {
            status: query.status,
          }
        : {}),
      ...(query.userId && currentUser.role === UserRole.ADMIN
        ? {
            userId: query.userId,
          }
        : {}),
      ...(query.roomId
        ? {
            roomId: query.roomId,
          }
        : {}),
      ...(query.startFrom || query.startTo
        ? {
            startAt: {
              ...(query.startFrom
                ? {
                    gte: new Date(query.startFrom),
                  }
                : {}),
              ...(query.startTo
                ? {
                    lte: new Date(query.startTo),
                  }
                : {}),
            },
          }
        : {}),
    };

    const orderBy: Prisma.BookingOrderByWithRelationInput = {
      [query.sortBy ?? 'startAt']: query.sortOrder ?? 'asc',
    };

    const [items, total] = await Promise.all([
      this.prisma.booking.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          user: {
            select: {
              id: true,
              email: true,
              role: true,
            },
          },
          room: true,
        },
      }),
      this.prisma.booking.count({ where }),
    ]);

    return {
      items,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  async findOne(
    id: string,
    currentUser: AuthenticatedUser,
  ): Promise<BookingWithRelations> {
    const booking = await this.prisma.booking.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            role: true,
          },
        },
        room: true,
      },
    });

    if (!booking) {
      throw new NotFoundException(`Booking with id "${id}" not found`);
    }

    this.ensureCanAccessBooking(booking.user.id, currentUser);

    return booking;
  }

  async cancel(
    id: string,
    currentUser: AuthenticatedUser,
  ): Promise<BookingWithRelations> {
    const booking = await this.ensureBookingExists(id);
    this.ensureCanAccessBooking(booking.userId, currentUser);

    return this.prisma.booking.update({
      where: { id },
      data: {
        status: BookingStatus.CANCELLED,
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            role: true,
          },
        },
        room: true,
      },
    });
  }

  async remove(
    id: string,
    currentUser: AuthenticatedUser,
  ): Promise<BookingWithRelations> {
    const booking = await this.ensureBookingExists(id);
    this.ensureCanAccessBooking(booking.userId, currentUser);

    return this.prisma.booking.delete({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            role: true,
          },
        },
        room: true,
      },
    });
  }

  private validateTimeRange(startAt: Date, endAt: Date): void {
    if (Number.isNaN(startAt.getTime()) || Number.isNaN(endAt.getTime())) {
      throw new BadRequestException('Invalid booking dates');
    }

    if (startAt >= endAt) {
      throw new BadRequestException('startAt must be earlier than endAt');
    }
  }

  private async ensureUserExists(userId: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });

    if (!user) {
      throw new NotFoundException(`User with id "${userId}" not found`);
    }
  }

  private async ensureRoomExists(roomId: string): Promise<void> {
    const room = await this.prisma.room.findUnique({
      where: { id: roomId },
      select: { id: true },
    });

    if (!room) {
      throw new NotFoundException(`Room with id "${roomId}" not found`);
    }
  }

  private ensureCanCreateBookingForUser(
    targetUserId: string,
    currentUser: AuthenticatedUser,
  ): void {
    if (currentUser.role === UserRole.ADMIN) {
      return;
    }

    if (targetUserId !== currentUser.sub) {
      throw new ForbiddenException(
        'You can create bookings only for your own account',
      );
    }
  }

  private ensureCanAccessBooking(
    bookingUserId: string,
    currentUser: AuthenticatedUser,
  ): void {
    if (currentUser.role === UserRole.ADMIN) {
      return;
    }

    if (bookingUserId !== currentUser.sub) {
      throw new ForbiddenException(
        'You can access only your own bookings',
      );
    }
  }

  private async ensureBookingExists(
    id: string,
  ): Promise<{ id: string; userId: string }> {
    const booking = await this.prisma.booking.findUnique({
      where: { id },
      select: { id: true, userId: true },
    });

    if (!booking) {
      throw new NotFoundException(`Booking with id "${id}" not found`);
    }

    return booking;
  }

  private async ensureRoomIsAvailable(
    roomId: string,
    startAt: Date,
    endAt: Date,
  ): Promise<void> {
    const overlappingBooking = await this.prisma.booking.findFirst({
      where: {
        roomId,
        status: {
          not: BookingStatus.CANCELLED,
        },
        startAt: {
          lt: endAt,
        },
        endAt: {
          gt: startAt,
        },
      },
      select: { id: true },
    });

    if (overlappingBooking) {
      throw new BadRequestException(
        'This room is already booked for the selected time range',
      );
    }
  }
}
