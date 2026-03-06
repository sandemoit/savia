# Repository Guidelines

## Project Structure & Module Organization
This repository is an npm workspace monorepo:
- `apps/wa-gateway`: WhatsApp connector (Baileys).
- `apps/api-core`: API/message processing service.
- `apps/scheduler`: scheduled/reminder worker.
- `packages/database`: Prisma schema, migrations, and seed data.
- `packages/{queue,prompt-engine,ai-provider,shared-types}`: shared runtime libraries.
- `infra/compose/docker-compose.yml`: local PostgreSQL + Redis stack.

Keep service entrypoints in `src/index.js` and place shared logic in `packages/*` instead of duplicating it across apps.

## Build, Test, and Development Commands
- `npm install`: install all workspace dependencies (Node 20+).
- `npm run infra:up` / `npm run infra:down`: start/stop PostgreSQL and Redis.
- `npm run infra:logs`: follow infrastructure logs.
- `npm run db:generate`: regenerate Prisma client.
- `npm run db:migrate`: apply local Prisma migrations.
- `npm run db:seed`: seed initial family data.
- `npm run db:studio`: open Prisma Studio.
- `npm run dev:wa`, `npm run dev:api`, `npm run dev:scheduler`: run services in watch mode.

## Coding Style & Naming Conventions
Current code is JavaScript (CommonJS) with:
- 2-space indentation, semicolons, and single quotes.
- `camelCase` for variables/functions, `PascalCase` for Prisma models, `UPPER_SNAKE_CASE` for constants.
- Workspace/package names in `kebab-case` (for example `@family-ai/api-core`).

No formatter/linter config is committed yet, so keep style consistent with existing files and keep modules small and focused.

## Testing Guidelines
No automated test framework is configured in this snapshot. Minimum validation before PR:
- bring up infra (`npm run infra:up`),
- run changed services,
- verify key flow manually (WA message -> queue -> API/database).

When adding tests, use `*.test.js` naming and add a workspace `test` script so tests can be run from root.

## Commit & Pull Request Guidelines
Git history is not available in this workspace snapshot, so use Conventional Commits:
- `feat(api-core): add message deduplication`
- `fix(database): handle null reminder date`

PRs should include:
- concise summary and touched workspaces,
- setup or migration changes (`.env`, Prisma, Docker),
- verification steps/commands,
- screenshots only for UI/dashboard changes.

## Security & Configuration Tips
Copy `.env.example` to `.env` and never commit secrets. Replace placeholder seed values (phone numbers, API keys) before running in shared environments.
