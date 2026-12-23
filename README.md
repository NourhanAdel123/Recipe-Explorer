# Recipe Explorer

A responsive **Angular 21** web application for discovering recipes, exploring cooking details, managing simulated CRUD operations, saving favorites, and planning weekly meals using the [DummyJSON Recipes API](https://dummyjson.com/docs/recipes).

## Features

- **Recipe Discovery (`/`)**
  - Responsive grid of recipe cards with image fallback, cuisine, rating, difficulty badge, and prep time
  - Debounced keyword search unified with filter, sort, and pagination requests (`switchMap` + `catchError` + `takeUntilDestroyed`)
  - Server-side filtering by **Tag** and **Meal Type**
  - Client-side filtering by **Cuisine** and **Difficulty** (derived from the current page dataset)
  - Sorting by **Name**, **Rating**, **Prep time**, **Cook time**, or **Calories** (`asc` / `desc`)
  - Reusable pagination component backed by API `total`, `skip`, and `limit` metadata
  - Reusable loading, error (with retry), and empty states
- **Recipe Details (`/recipes/:id`)**
  - Full metadata (cuisine, difficulty, rating, review count, prep/cook/total time, servings, calories, meal types, tags)
  - Readable ingredients list and numbered cooking instructions
  - Actions to save/remove from favorites, assign to a day in the weekly meal plan, edit, or delete (with confirmation dialog)
- **Simulated Recipe Management (`/recipes/new`, `/recipes/:id/edit`, Delete)**
  - Reusable reactive form for creating (`POST /recipes/add`) and editing (`PATCH /recipes/:id`) recipes
  - Confirmation dialog before sending `DELETE /recipes/:id`
  - Session-level in-memory state overlay (`RecipeSessionStore`) and toast feedback
- **Favorites (`/favorites`)**
  - Save/remove favorites from recipe cards or the details page
  - Persisted in browser `localStorage` (`recipe-explorer:favorites`) across refreshes
  - Helpful empty state with link back to recipe discovery
- **Weekly Meal Planner (`/meal-planner`)** *(Bonus)*
  - 7-day grid (Monday–Sunday) with empty states per day
  - Assign, change, remove, or clear recipes for the week
  - Persisted in browser `localStorage` (`recipe-explorer:meal-plan`) across refreshes

## Tech Stack

- Angular 21 (Standalone Components, Signals, `OnPush` change detection, lazy-loaded routes)
- RxJS 7.8
- SCSS with CSS custom properties
- Vitest (`ng test`)

## Getting Started

```bash
# Install dependencies
npm install

# Start the development server (http://localhost:4200/)
npm start

# Production build
npm run build

# Run unit tests (single run)
npx ng test --watch=false
```

## Configuration

The API base URL is configured in:

- `src/environments/environment.ts` (production)
- `src/environments/environment.development.ts` (development)

```ts
export const environment = {
  production: false,
  apiBaseUrl: 'https://dummyjson.com',
};
```

## Project Structure

```text
src/app/
├── layout/
│   ├── navbar/             # Sticky top navigation bar
│   └── footer/             # Footer with API attribution
├── shared/
│   ├── components/
│   │   ├── loading-state/  # Reusable accessible spinner/status
│   │   ├── error-state/    # Reusable alert with optional retry
│   │   ├── pagination/     # Reusable responsive paginator
│   │   ├── confirm-dialog/ # Reusable accessible alertdialog
│   │   └── toast-container/# Global toast notifications
│   └── services/
│       └── toast.service.ts
└── features/
    ├── recipes/
    │   ├── constants/      # Static filter/sort/pagination constants
    │   ├── models/         # TypeScript interfaces & query types
    │   ├── services/       # RecipesService (DummyJSON HTTP client)
    │   ├── state/          # RecipeListStore, RecipeDetailsStore, RecipeSessionStore
    │   ├── components/     # RecipeCard, RecipeSearch, RecipeFilters
    │   └── pages/          # RecipeList, RecipeDetails, RecipeForm
    ├── favorites/
    │   ├── services/       # FavoritesService (localStorage)
    │   └── pages/          # FavoritesPage
    └── meal-planner/
        ├── models/         # DayOfWeek & WeeklyMealPlan types
        ├── services/       # MealPlannerService (localStorage)
        └── pages/          # MealPlannerPage
```

## Assumptions & Notes

- **Simulated CRUD:** DummyJSON's `POST`, `PUT`, `PATCH`, and `DELETE` endpoints return simulated responses and do not modify the server dataset. Changes are reflected immediately in memory via `RecipeSessionStore` for the current session and reset on a full page refresh.
- **Local Persistence:** Favorites and weekly meal plans are stored in browser `localStorage` and remain after refreshing on the same browser.
- **Client-Side Filters:** DummyJSON has no dedicated endpoints for `cuisine` or `difficulty`, so those filters operate on the currently retrieved page of recipes.
- **Optional Fields:** API fields that may be absent (such as image, rating, prep/cook time, ingredients, or instructions) are handled gracefully with fallbacks.
- **No Authentication:** As a frontend-only assignment, no login, user accounts, or backend are required.
