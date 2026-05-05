## Запуск

```bash
cp .env.example .env
# подставь TELEGRAM_BOT_TOKEN от @BotFather

docker compose up --build
```

После старта:

- RabbitMQ Management UI: http://localhost:15672 (guest/guest)
- Producer: http://localhost:3000
- Swagger UI: http://localhost:3000/api/docs
- Swagger JSON: http://localhost:3000/api/docs-json
- Consumer healthcheck: http://localhost:3001/health
- Notifier healthcheck: http://localhost:3002/health

## Локальная разработка без Docker

```bash
npm install

# терминал 1 — RabbitMQ
docker run --rm -p 5672:5672 -p 15672:15672 rabbitmq:3.13-management-alpine

# терминал 2 — producer
RABBITMQ_URL=amqp://guest:guest@localhost:5672 npm run dev:producer

# терминал 3 — consumer
RABBITMQ_URL=amqp://guest:guest@localhost:5672 npm run dev:consumer

# терминал 4 — notifier
RABBITMQ_URL=amqp://guest:guest@localhost:5672 \
TELEGRAM_BOT_TOKEN=<your-token> \
npm run dev:notifier
```

## API

### Swagger

Producer HTTP API документирован через Swagger:

- UI: `GET /api/docs`
- JSON: `GET /api/docs-json`

### Отправить сообщение

```bash
curl -X POST http://localhost:3000/api/chat/c1/messages \
  -H 'content-type: application/json' \
  -d '{
    "authorId": "550e8400-e29b-41d4-a716-446655440000",
    "body": "Привет",
    "direction": "outbound",
    "channel": "telegram",
    "externalChatId": "123456789"
  }'
```

Ответ:

```json
{ "accepted": true, "messageId": "<uuid>", "eventId": "<uuid>" }
```

### Telegram webhook

```bash
curl -X POST http://localhost:3000/api/telegram/<botId>/webhook \
  -H 'content-type: application/json' \
  -d '{
    "message": {
      "message_id": 1,
      "text": "ping",
      "chat": { "id": 123 },
      "from": { "id": 456 }
    }
  }'
```

## Тесты

```bash
npm test
npm run test:e2e
npm run test:cov
```

Покрытие включает:

- unit-тесты на application services и idempotency
- e2e-проверки producer HTTP API
- coverage-режим через Jest

## Перед Push На GitHub

Минимальная последовательность проверки:

```bash
npm install
npm run typecheck
npm test
npm run test:e2e
npm run build
```

Если нужен один агрегированный прогон без сборки:

```bash
npm run verify
```

Для локальной ручной проверки API:

```bash
RABBITMQ_URL=amqp://guest:guest@localhost:5672 npm run dev:producer
```

После старта открой:

- `http://localhost:3000/api/docs`
- `http://localhost:3000/api/health`

## Дальнейшие шаги (что не входило в скоуп)

- Persistence: заменить `InMemory*Repository` на Postgres + outbox-таблицу (atomic state + публикация).
- Idempotency-store: вынести в Redis (`SET NX EX`) или Postgres unique constraint, как только сервис горизонтально масштабируется.
- Observability: OpenTelemetry tracing с `eventId` как correlation-id через все три сервиса.
- Security: подпись Telegram webhook (`X-Telegram-Bot-Api-Secret-Token`), HMAC-валидация внутренних HTTP-эндпоинтов.
