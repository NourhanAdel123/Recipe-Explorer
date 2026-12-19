import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/recipes/pages/recipe-list/recipe-list').then((m) => m.RecipeList),
    title: 'Recipe Explorer',
  },
  {
    path: '**',
    redirectTo: '',
  },
];
