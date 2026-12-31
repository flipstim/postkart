# SPDX-FileCopyrightText: Copyright (C) Nicolas Lamirault <nicolas.lamirault@gmail.com>
# SPDX-License-Identifier: Apache-2.0

PORT ?= 8000

.DEFAULT_GOAL := help

.PHONY: help
help: ## Affiche cette aide
	@awk 'BEGIN {FS = ":.*##"} /^[a-z-]+:.*##/ {printf "  %-8s %s\n", $$1, $$2}' $(MAKEFILE_LIST)

.PHONY: run
run: ## Sert le jeu sur http://localhost:8000 (autre port : PORT=<port>)
	@python3 -m http.server $(PORT) --bind 127.0.0.1 --directory src

.PHONY: deps
deps: ## Installe Playwright et son navigateur, pour les tests
	@npm install --no-save --no-package-lock playwright
	@npx playwright install chromium

.PHONY: test
test: ## Lance les tests (la première fois : make deps)
	@set -e; for t in $(filter-out tests/page.mjs,$(wildcard tests/*.mjs)); do echo "== $$t"; node $$t; done
