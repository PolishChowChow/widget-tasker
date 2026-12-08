# Server structure

NestJS 12 (ESM) + TypeORM + MySQL 8.4. Validation: Zod via `StandardSchemaValidationPipe`.

```
src/
  main.ts               bootstrap (listen on PORT)
  app.setup.ts          global prefix /api, validation pipe, CORS — shared with e2e tests
  app.module.ts         composes infrastructure + feature modules (no logic of its own)
  observe.ts            NestJS Observe (APM), active only in production with keys
  config/env.schema.ts  every env variable, validated at startup
  database/
    database.module.ts  TypeORM connection (from env)
    database.options.ts connection options shared by the app and the TypeORM CLI
    data-source.ts      TypeORM CLI entry point (migrations)
    entity-base.ts      EntityBase (id GUID, createdAt, updatedAt) + touched()
    migrations/         generated migrations, run automatically on startup
  health/               GET /api/health (liveness), GET /api/ready (database ping)
  auth/                 accounts and sessions: User/Session entities, scrypt passwords,
                        opaque bearer tokens (SHA-256 stored), throttled sign-in/sign-up;
                        @nestjs/authentication's global guard: every route needs a session unless @Public()
  tasks/                feature module: entity, schemas, service, controller, response mapper
test/                   e2e tests: the real AppModule over HTTP on in-memory SQLite
```

## Adding a model (e.g. `tags`)

1. `src/tags/tag.entity.ts`: `@Entity('tags') export class Tag extends EntityBase { ... }`
2. `src/tags/tags.schemas.ts`: Zod schemas for create / update (+ inferred types)
3. `src/tags/tag.response.ts`: `toTagResponse()` — never return entities directly
4. `src/tags/tags.service.ts`, `tags.controller.ts`, `tags.module.ts`
   (`TypeOrmModule.forFeature([Tag])`); updates go through `repo.update(where, touched(changes))`
5. Add `TagsModule` to `imports` in `app.module.ts`
6. Migration (MySQL running: `docker compose up -d mysql`):
   `npm run db:migration:generate -- src/database/migrations/CreateTags`, read the SQL, commit it
7. Tests: `tags.schemas.spec.ts` (unit), `test/tags.e2e-spec.ts` (HTTP)

## Commands

| | |
|---|---|
| `docker compose up -d --build` | MySQL + API on http://localhost:8685/api |
| `docker compose up -d mysql` + `npm run start:dev` | API on the host with watch mode |
| `npm test` / `npm run test:e2e` | unit / e2e (no MySQL needed) |
| `npm run db:migrate` | apply migrations (also done on API startup) |
| `npm run db:migration:check` | exit 0 when entities and migrations agree |

## Endpoints

| Method | Path | Body / query | |
|---|---|---|---|
| GET | /api/tasks | | ordered by `position` |
| POST | /api/tasks | `{ name }` (3–60 chars, trimmed) | 201, appended at the end |
| GET | /api/tasks/:id | | 404 if missing |
| PATCH | /api/tasks/:id | `{ name?, checked? }` | |
| DELETE | /api/tasks/:id | | 204 |
| PUT | /api/tasks/order | `{ ids: guid[] }` | sets positions in that order |
| DELETE | /api/tasks | `?checked=true` (only done) / none (all) | `{ removed }` |
| POST | /api/v1/auth/password/sign-up | `{ name?, email, password }` (8–128 chars) | 201 `{ token, user, linkedProviders, hasPassword }`; 409 taken |
| POST | /api/v1/auth/password/sign-in | `{ email, password }` | 200 same shape; 401; 429 (30/IP, 10/account per 15 min) |
| POST | /api/v1/auth/sign-out | `Authorization: Bearer` | 204 |
| GET | /api/v1/auth/me | `Authorization: Bearer` | 200 the session without the token; 401 |
