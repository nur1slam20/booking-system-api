import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AuthenticatedUser } from '../auth/types/authenticated-user.type';
import { CreateBookingDto } from './dto/create-booking.dto';
import { FindBookingsQueryDto } from './dto/find-bookings-query.dto';
import { BookingsService } from './bookings.service';

@ApiTags('bookings')
@Controller('bookings')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Authentication required' })
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Post()
  @ApiOperation({ summary: 'Create booking' })
  @ApiCreatedResponse({ description: 'Booking created successfully' })
  @ApiBadRequestResponse({
    description: 'Invalid dates or room is already booked for this time range',
  })
  @ApiNotFoundResponse({ description: 'User or room not found' })
  create(
    @Body() createBookingDto: CreateBookingDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ) {
    return this.bookingsService.create(createBookingDto, currentUser);
  }

  @Get()
  @ApiOperation({ summary: 'Get all bookings' })
  @ApiOkResponse({ description: 'Bookings returned successfully' })
  findAll(
    @CurrentUser() currentUser: AuthenticatedUser,
    @Query() query: FindBookingsQueryDto,
  ) {
    return this.bookingsService.findAll(currentUser, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get booking by id' })
  @ApiOkResponse({ description: 'Booking returned successfully' })
  @ApiNotFoundResponse({ description: 'Booking not found' })
  findOne(
    @Param('id') id: string,
    @CurrentUser() currentUser: AuthenticatedUser,
  ) {
    return this.bookingsService.findOne(id, currentUser);
  }

  @Patch(':id/cancel')
  @ApiOperation({ summary: 'Cancel booking' })
  @ApiOkResponse({ description: 'Booking cancelled successfully' })
  @ApiNotFoundResponse({ description: 'Booking not found' })
  cancel(
    @Param('id') id: string,
    @CurrentUser() currentUser: AuthenticatedUser,
  ) {
    return this.bookingsService.cancel(id, currentUser);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete booking' })
  @ApiOkResponse({ description: 'Booking deleted successfully' })
  @ApiNotFoundResponse({ description: 'Booking not found' })
  remove(
    @Param('id') id: string,
    @CurrentUser() currentUser: AuthenticatedUser,
  ) {
    return this.bookingsService.remove(id, currentUser);
  }
}
