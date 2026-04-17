import { AuthModule } from './auth/auth.module';
import { Module } from '@nestjs/common';
import { BookingsModule } from './bookings/bookings.module';
import { PrismaModule } from './prisma/prisma.module';
import { RoomsModule } from './rooms/rooms.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [PrismaModule, UsersModule, AuthModule, RoomsModule, BookingsModule],
})
export class AppModule {}
