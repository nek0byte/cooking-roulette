# Execution Plan: Recipe Catalog & Roulette Engine

tasks:
  - id: TASK-001
    description: Implement domain types, weighted random selection algorithm, and unit test suite.
    dependencies: []
    expected_files:
      - src/lib/types/roulette.ts
      - src/lib/roulette/weighted-random.ts
      - src/lib/roulette/weighted-random.test.ts
    expected_commands:
      - npm run test:run
      - npx tsc --noEmit
    required_scopes:
      - MODIFY_FILES
      - RUN_TESTS
    acceptance_criteria:
      - AC-3.1
      - AC-3.2
      - AC-3.3
      - AC-3.4
    architecture_components:
      - Domain Types (src/lib/types/roulette.ts)
      - Weighted Random Engine (src/lib/roulette/weighted-random.ts)

  - id: TASK-002
    description: Implement public Recipe Catalog list and detail pages with presentational components and custom 404 handling.
    dependencies: []
    expected_files:
      - src/components/recipes/recipe-card.tsx
      - src/components/recipes/ingredient-list.tsx
      - src/app/recipes/page.tsx
      - src/app/recipes/[id]/page.tsx
      - src/app/recipes/[id]/not-found.tsx
    expected_commands:
      - npx tsc --noEmit
      - npm run lint
    required_scopes:
      - MODIFY_FILES
      - RUN_TESTS
    acceptance_criteria:
      - AC-1.1
      - AC-1.2
      - AC-1.3
      - AC-1.4
      - AC-1.5
      - AC-2.1
      - AC-2.2
      - AC-2.3
      - AC-2.4
      - AC-2.5
    architecture_components:
      - Recipe Catalog (/recipes - RSC)
      - Recipe Detail (/recipes/[id] - RSC)
      - Recipe Presentational Components (RecipeCard, IngredientList)

  - id: TASK-003
    description: Implement auth session helper and roulette server actions for pool creation, recipe attachment/removal, and weighted spin execution.
    dependencies:
      - TASK-001
    expected_files:
      - src/lib/auth/session.ts
      - src/actions/roulette.ts
    expected_commands:
      - npx tsc --noEmit
      - npm run lint
    required_scopes:
      - MODIFY_FILES
      - RUN_TESTS
    acceptance_criteria:
      - AC-4.1
      - AC-4.2
      - AC-4.3
      - AC-4.4
    architecture_components:
      - Auth Helper (src/lib/auth/session.ts)
      - Server Actions (src/actions/roulette.ts)

  - id: TASK-004
    description: Implement auth-gated roulette page shell and client components (pool manager, recipe picker dialog, animated spin wheel, spin result card, spin history).
    dependencies:
      - TASK-001
      - TASK-002
      - TASK-003
    expected_files:
      - src/components/roulette/pool-manager.tsx
      - src/components/roulette/recipe-picker-dialog.tsx
      - src/components/roulette/spin-wheel.tsx
      - src/components/roulette/spin-result-card.tsx
      - src/components/roulette/spin-history-list.tsx
      - src/app/roulette/page.tsx
      - src/app/roulette/not-found.tsx
    expected_commands:
      - npx tsc --noEmit
      - npm run lint
    required_scopes:
      - MODIFY_FILES
      - RUN_TESTS
    acceptance_criteria:
      - AC-4.1
      - AC-4.5
    architecture_components:
      - Roulette Route Shell (/roulette - RSC)
      - Roulette UI Components (PoolManager, RecipePickerDialog, SpinWheel, SpinResultCard, SpinHistoryList)

  - id: TASK-005
    description: Run comprehensive test suite, TypeScript typecheck, ESLint, and Next.js production build verification.
    dependencies:
      - TASK-001
      - TASK-002
      - TASK-003
      - TASK-004
    expected_files: []
    expected_commands:
      - npm run test:run
      - npx tsc --noEmit
      - npm run lint
      - npm run build
    required_scopes:
      - RUN_TESTS
      - RUN_BUILD
    acceptance_criteria:
      - AC-1.1
      - AC-1.2
      - AC-1.3
      - AC-1.4
      - AC-1.5
      - AC-2.1
      - AC-2.2
      - AC-2.3
      - AC-2.4
      - AC-2.5
      - AC-3.1
      - AC-3.2
      - AC-3.3
      - AC-3.4
      - AC-4.1
      - AC-4.2
      - AC-4.3
      - AC-4.4
      - AC-4.5
    architecture_components:
      - System Integration & Build Validation

  - id: TASK-006
    description: Implement GitHub Actions CI/CD workflow (.github/workflows/ci.yml) with clean cache, lint, typecheck, vitest junit reporter, and Next.js build.
    dependencies: []
    expected_files:
      - .github/workflows/ci.yml
    expected_commands:
      - npm run test:run
      - npm run lint
      - npx tsc --noEmit
    required_scopes:
      - MODIFY_FILES
      - RUN_TESTS
    acceptance_criteria:
      - AC-8.1
    architecture_components:
      - CI/CD Automation (.github/workflows/ci.yml)

  - id: TASK-007
    description: Build wheel slice geometry calculator and audio synthesizer (src/lib/roulette/wheel-math.ts).
    dependencies: []
    expected_files:
      - src/lib/roulette/wheel-math.ts
    expected_commands:
      - npx tsc --noEmit
      - npm run test:run
    required_scopes:
      - MODIFY_FILES
    acceptance_criteria:
      - AC-5.1
      - AC-5.3
    architecture_components:
      - Wheel Geometry & Audio (src/lib/roulette/wheel-math.ts)

  - id: TASK-008
    description: Upgrade SpinWheel to dynamic SVG pie wheel with Framer Motion deceleration curve, audio ticks, and reduced motion safety.
    dependencies:
      - TASK-007
    expected_files:
      - src/components/roulette/spin-wheel.tsx
    expected_commands:
      - npx tsc --noEmit
    required_scopes:
      - MODIFY_FILES
    acceptance_criteria:
      - AC-5.1
      - AC-5.2
      - AC-5.3
      - AC-5.4
    architecture_components:
      - SVG Roulette Wheel (src/components/roulette/spin-wheel.tsx)

  - id: TASK-009
    description: Implement in-place pool recipe weight stepper (+/-) and pool delete actions.
    dependencies: []
    expected_files:
      - src/actions/roulette.ts
      - src/components/roulette/pool-manager.tsx
    expected_commands:
      - npx tsc --noEmit
    required_scopes:
      - MODIFY_FILES
    acceptance_criteria:
      - AC-6.1
      - AC-6.2
      - AC-6.3
    architecture_components:
      - Pool Management (src/components/roulette/pool-manager.tsx)
      - Server Actions (src/actions/roulette.ts)

  - id: TASK-010
    description: Implement recipe catalog search and filter bar (cuisine, difficulty, prep time) synced to URL search parameters.
    dependencies: []
    expected_files:
      - src/components/recipes/recipe-filters.tsx
      - src/app/recipes/page.tsx
    expected_commands:
      - npx tsc --noEmit
    required_scopes:
      - MODIFY_FILES
    acceptance_criteria:
      - AC-7.1
      - AC-7.2
      - AC-7.3
    architecture_components:
      - Catalog Filter Bar (src/components/recipes/recipe-filters.tsx)
      - Recipe Catalog RSC (src/app/recipes/page.tsx)

  - id: TASK-011
    description: Configure Linear workspace team CR, cycle schedule, project board, taxonomy labels, and GitHub automation.
    dependencies: []
    expected_files:
      - docs/LINEAR_SETUP.md
    expected_commands: []
    required_scopes:
      - MODIFY_FILES
    acceptance_criteria:
      - AC-8.2
    architecture_components:
      - Project Management & Linear Integration
