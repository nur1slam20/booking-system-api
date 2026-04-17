# booking-system-api

Backend pet project для сервиса бронирования комнат и временных слотов на `NestJS` + `Prisma` + `PostgreSQL`.

## Что уже есть

- `NestJS` c простой модульной структурой
- `Prisma` через отдельные `PrismaModule` и `PrismaService`
- `PostgreSQL` и запуск API через `docker-compose.yml`
- глобальный `ValidationPipe`
- `Swagger` на `/docs`
- `JWT` auth с endpoint-ами `register`, `login`, `me`, `change-password`
- ролевая защита для изменения комнат
- доступ к бронированиям через JWT с разделением `ADMIN` / `USER`
- публичная регистрация вынесена в `auth/register`
- обновление собственного профиля через `users/me`
- базовые модели `User`, `Room`, `Booking`
- CRUD для `rooms`
- базовые endpoints для `users` и `bookings`
- проверка пересечения бронирований по комнате
- базовый seed для тестовых пользователей, комнат и одной брони
- настройка `Jest` + `Supertest`
- `Dockerfile` для запуска приложения в контейнере

## Структура

```text
.
├── Dockerfile
├── docker-compose.yml
├── prisma
│   ├── migrations
│   ├── schema.prisma
│   └── seed.ts
├── src
│   ├── prisma
│   │   ├── prisma.module.ts
│   │   └── prisma.service.ts
│   ├── auth
│   │   ├── decorators
│   │   │   ├── current-user.decorator.ts
│   │   │   └── roles.decorator.ts
│   │   ├── dto
│   │   │   ├── change-password.dto.ts
│   │   │   ├── login.dto.ts
│   │   │   └── register.dto.ts
│   │   ├── guards
│   │   │   ├── jwt-auth.guard.ts
│   │   │   └── roles.guard.ts
│   │   ├── types
│   │   │   └── authenticated-user.type.ts
│   │   ├── auth.controller.ts
│   │   ├── auth.module.ts
│   │   ├── auth.service.ts
│   │   └── jwt.strategy.ts
│   ├── bookings
│   │   ├── dto
│   │   │   ├── create-booking.dto.ts
│   │   │   └── find-bookings-query.dto.ts
│   │   ├── bookings.controller.ts
│   │   ├── bookings.module.ts
│   │   └── bookings.service.ts
│   ├── rooms
│   │   ├── dto
│   │   │   ├── create-room.dto.ts
│   │   │   ├── find-rooms-query.dto.ts
│   │   │   └── update-room.dto.ts
│   │   ├── rooms.controller.ts
│   │   ├── rooms.module.ts
│   │   └── rooms.service.ts
│   ├── users
│   │   ├── dto
│   │   │   ├── create-user.dto.ts
│   │   │   └── update-profile.dto.ts
│   │   ├── users.controller.ts
│   │   ├── users.module.ts
│   │   └── users.service.ts
│   ├── app.module.ts
│   └── main.ts
└── test
    ├── jest-e2e.json
    └── rooms.e2e-spec.ts
```

## Запуск

### Локально

1. Установить зависимости:

```bash
pnpm install
```

2. Поднять PostgreSQL:

```bash
docker compose up -d
```

3. Скопировать переменные окружения:

```bash
cp .env.example .env
```

Задать `JWT_SECRET` в `.env`.

4. Сгенерировать Prisma Client и применить миграции:

```bash
pnpm prisma generate
pnpm prisma migrate dev
```

5. Заполнить проект тестовыми данными:

```bash
pnpm seed
```

6. Запустить приложение:

```bash
pnpm start:dev
```

### Через Docker Compose

```bash
docker compose up --build
```

Это поднимет:

- `postgres` на `localhost:5432`
- `api` на `http://localhost:3000`

Миграции в контейнере API применяются автоматически при старте.

## Полезные команды

```bash
pnpm build
pnpm test
pnpm test:e2e
pnpm prisma:migrate:deploy
pnpm prisma studio
```

## API

- `POST /api/auth/login`
- `POST /api/auth/register`
- `GET /api/auth/me`
- `PATCH /api/auth/change-password`
- `GET /api/users`
- `GET /api/users/:id`
- `POST /api/users`
- `PATCH /api/users/me`
- `GET /api/rooms?page=1&limit=10&search=conference&minCapacity=2&sortBy=name&sortOrder=asc`
- `GET /api/rooms/:id`
- `POST /api/rooms`
- `PATCH /api/rooms/:id`
- `DELETE /api/rooms/:id`
- `GET /api/bookings?page=1&limit=10&status=PENDING&roomId=...&startFrom=...&startTo=...`
- `GET /api/bookings/:id`
- `POST /api/bookings`
- `PATCH /api/bookings/:id/cancel`
- `DELETE /api/bookings/:id`

Правила доступа к бронированиям:

- `ADMIN` видит и управляет всеми бронированиями
- `USER` видит и управляет только своими бронированиями
- `USER` может создавать бронь только для собственного `userId`
- `USER` не может создавать бронь сразу со статусом `CONFIRMED`
- список бронирований поддерживает фильтры, сортировку и пагинацию

Правила доступа к пользователям:

- `POST /api/auth/register` создаёт обычного пользователя с ролью `USER`
- `POST /api/users` доступен только `ADMIN`
- `GET /api/users` доступен только `ADMIN`
- `GET /api/users/:id` доступен `ADMIN` или самому владельцу профиля
- `PATCH /api/users/me` позволяет пользователю обновить свой email
- `PATCH /api/auth/change-password` позволяет сменить пароль по текущему паролю

В списке комнат доступны:

- `page`, `limit`
- `search`
- `minCapacity`, `maxCapacity`
- `sortBy=name|capacity|createdAt`
- `sortOrder=asc|desc`

В списке бронирований доступны:

- `page`, `limit`
- `status`
- `roomId`
- `startFrom`, `startTo`
- `userId` для `ADMIN`
- `sortBy=startAt|createdAt`
- `sortOrder=asc|desc`

Swagger доступен по адресу:

```text
http://localhost:3000/docs
```

## Быстрый Demo Flow

1. Выполнить seed:

```bash
pnpm seed
```

2. Залогиниться под админом:

```text
POST /api/auth/login
admin@example.com / password123
```

3. Создать комнату под `ADMIN`.

4. Зарегистрировать обычного пользователя через:

```text
POST /api/auth/register
```

5. Залогиниться под пользователем и создать бронь.

6. Попробовать создать пересекающуюся бронь на ту же комнату и время.
Ожидаемый результат: `400 Bad Request`.

7. Проверить `GET /api/auth/me`, `PATCH /api/users/me` и `PATCH /api/auth/change-password`.

Тестовые пользователи из seed:

```text
admin@example.com / password123
user@example.com / password123
```

## Что покрыто сейчас

- регистрация и логин
- роли `ADMIN` / `USER`
- просмотр и обновление собственного профиля
- смена пароля
- CRUD для комнат
- создание, просмотр, отмена и удаление бронирований
- проверка пересечения бронирований по времени
- фильтрация, сортировка и пагинация списков
- запуск локально и через Docker

## Можно добавить позже

- обновление бронирования при реальной необходимости
- более полное покрытие e2e и unit-тестами
- CI/CD
- refresh tokens
- email-based flows
