.PHONY: help install dev build start typecheck lint test test-e2e check clean ports stop db-up db-down db-generate db-migrate db-test remind

PORT ?= 3000
ENV_FILE ?= .env.local
TEST_DATABASE_URL ?= postgres://postgres:postgres@127.0.0.1:54330/planner_test
ENV := bun --env-file=$(ENV_FILE)

help: ## Show available targets
	@grep -E '^[a-zA-Z0-9_-]+:.*?## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-12s\033[0m %s\n", $$1, $$2}'

install: ## Install dependencies
	bun install

dev: ## Run the dev server (PORT=3000) with local file storage
	@bun scripts/local-storage.ts & storage=$$!; trap "kill $$storage" EXIT; \
	bun run dev --dotenv $(ENV_FILE) --port $(PORT)

build: ## Production build
	bun run build

start: build ## Build, then serve the production build
	PORT=$(PORT) node --env-file=$(ENV_FILE) .output/server/index.mjs

typecheck: ## Type-check with vue-tsc
	bun run typecheck

lint: ## Lint with ESLint
	bun run lint

test: ## Unit tests
	bun run test

test-e2e: db-test build ## Browser and API tests on a separate database (needs Chrome and db-up)
	TEST_DATABASE_URL=$(TEST_DATABASE_URL) bunx playwright test

check: typecheck lint test build ## Typecheck, lint, unit tests and build (run before pushing)

clean: ## Remove build output
	rm -rf .nuxt .output test-results

ports: ## Show the process listening on PORT
	@lsof -nP -iTCP:$(PORT) -sTCP:LISTEN || echo "port $(PORT) is free"

stop: ## Stop whatever listens on PORT (SIGTERM)
	@pids=$$(lsof -t -nP -iTCP:$(PORT) -sTCP:LISTEN); \
	if [ -z "$$pids" ]; then echo "nothing listening on $(PORT)"; else kill $$pids && echo "stopped: $$(echo $$pids)"; fi

db-up: ## Start the local Postgres in Docker (port 54330)
	docker compose up -d --wait

db-down: ## Stop the local Postgres (data is kept)
	docker compose down

db-generate: ## Create a migration from schema changes
	$(ENV) x drizzle-kit generate

db-migrate: ## Apply migrations to the database in ENV_FILE
	$(ENV) x drizzle-kit migrate

remind: ## Send today's reminders now through the server on PORT (sends real email if SMTP is set)
	$(ENV) -e 'const r = await fetch("http://localhost:$(PORT)/api/cron/reminders", { headers: { authorization: "Bearer " + process.env.CRON_SECRET } }); console.log(r.status, await r.text())'

db-test: ## Create and migrate the test database
	@docker compose exec -T postgres psql -U postgres -tc "select 1 from pg_database where datname='planner_test'" | grep -q 1 || docker compose exec -T postgres createdb -U postgres planner_test
	DATABASE_URL=$(TEST_DATABASE_URL) bunx drizzle-kit migrate
