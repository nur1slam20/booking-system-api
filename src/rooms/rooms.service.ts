import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, Room } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateRoomDto } from './dto/create-room.dto';
import { FindRoomsQueryDto } from './dto/find-rooms-query.dto';
import { UpdateRoomDto } from './dto/update-room.dto';

type PaginatedRooms = {
  items: Room[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
};

@Injectable()
export class RoomsService {
  constructor(private readonly prisma: PrismaService) {}

  create(createRoomDto: CreateRoomDto): Promise<Room> {
    return this.prisma.room.create({
      data: createRoomDto,
    });
  }

  async findAll(query: FindRoomsQueryDto): Promise<PaginatedRooms> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const skip = (page - 1) * limit;

    const where: Prisma.RoomWhereInput = {
      ...(query.search
        ? {
            name: {
              contains: query.search,
              mode: 'insensitive',
            },
          }
        : {}),
      ...(query.minCapacity !== undefined || query.maxCapacity !== undefined
        ? {
            capacity: {
              ...(query.minCapacity !== undefined
                ? {
                    gte: query.minCapacity,
                  }
                : {}),
              ...(query.maxCapacity !== undefined
                ? {
                    lte: query.maxCapacity,
                  }
                : {}),
            },
          }
        : {}),
    };

    const orderBy: Prisma.RoomOrderByWithRelationInput = {
      [query.sortBy ?? 'createdAt']: query.sortOrder ?? 'desc',
    };

    const [items, total] = await Promise.all([
      this.prisma.room.findMany({
        where,
        skip,
        take: limit,
        orderBy,
      }),
      this.prisma.room.count({ where }),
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

  async findOne(id: string): Promise<Room> {
    const room = await this.prisma.room.findUnique({
      where: { id },
    });

    if (!room) {
      throw new NotFoundException(`Room with id "${id}" not found`);
    }

    return room;
  }

  async update(id: string, updateRoomDto: UpdateRoomDto): Promise<Room> {
    await this.findOne(id);

    return this.prisma.room.update({
      where: { id },
      data: updateRoomDto,
    });
  }

  async remove(id: string): Promise<Room> {
    await this.findOne(id);

    return this.prisma.room.delete({
      where: { id },
    });
  }
}
