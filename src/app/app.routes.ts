import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/recipes/pages/recipe-list/recipe-list').then((m) => m.RecipeList),
    title: 'Recipe Explorer',
  },
  {
    path: 'recipes/new',
    loadComponent: () =>
      import('./features/recipes/pages/recipe-form/recipe-form').then((m) => m.RecipeForm),
    title: 'Add Recipe · Recipe Explorer',
  },
  {
    path: 'favorites',
    loadComponent: () =>
      import('./features/favorites/pages/favorites-page/favorites-page').then(
        (m) => m.FavoritesPage,
      ),
    title: 'Favorites · Recipe Explorer',
  },
  {
    path: 'meal-planner',
    loadComponent: () =>
      import('./features/meal-planner/pages/meal-planner-page/meal-planner-page').then(
        (m) => m.MealPlannerPage,
      ),
    title: 'Meal Planner · Recipe Explorer',
  },
  {
    path: 'recipes/:id/edit',
    loadComponent: () =>
      import('./features/recipes/pages/recipe-form/recipe-form').then((m) => m.RecipeForm),
    title: 'Edit Recipe · Recipe Explorer',
  },
  {
    path: 'recipes/:id',
    loadComponent: () =>
      import('./features/recipes/pages/recipe-details/recipe-details').then((m) => m.RecipeDetails),
    title: 'Recipe Details · Recipe Explorer',
  },
  {
    path: '**',
    redirectTo: '',
  },
];
