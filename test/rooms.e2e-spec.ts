import { ValidationPipe } from '@nestjs/common';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { RoomsController } from '../src/rooms/rooms.controller';
import { RoomsService } from '../src/rooms/rooms.service';

describe('RoomsController (e2e)', () => {
  let app: INestApplication;

  const roomsServiceMock = {
    create: jest.fn().mockResolvedValue({
      id: 'room-1',
      name: 'Conference Room',
      capacity: 10,
      createdAt: new Date(),
      updatedAt: new Date(),
    }),
    findAll: jest.fn().mockResolvedValue([]),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [RoomsController],
      providers: [
        {
          provide: RoomsService,
          useValue: roomsServiceMock,
        },
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: {
          enableImplicitConversion: true,
        },
      }),
    );

    await app.init();
  });

  afterEach(async () => {
    jest.clearAllMocks();
    await app.close();
  });

  it('GET /api/rooms returns 200', async () => {
    await request(app.getHttpAdapter().getInstance())
      .get('/api/rooms')
      .expect(200);
  });

  it('POST /api/rooms returns 400 for invalid payload', async () => {
    await request(app.getHttpAdapter().getInstance())
      .post('/api/rooms')
      .send({ name: '', capacity: 0 })
      .expect(400);
  });
});
