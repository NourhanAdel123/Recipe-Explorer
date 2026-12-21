import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { RecipesService } from '../services/recipes.service';
import { RecipeDetailsStore } from './recipe-details.store';

describe('RecipeDetailsStore', () => {
  let store: RecipeDetailsStore;
  let recipesServiceMock: { getRecipeById: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    recipesServiceMock = {
      getRecipeById: vi.fn().mockReturnValue(
        of({
          id: 1,
          name: 'Classic Margherita Pizza',
          prepTimeMinutes: 20,
          cookTimeMinutes: 15,
          difficulty: 'Easy',
          ingredients: ['Dough', 'Tomato sauce'],
          instructions: ['Bake it'],
        }),
      ),
    };

    TestBed.configureTestingModule({
      providers: [RecipeDetailsStore, { provide: RecipesService, useValue: recipesServiceMock }],
    });

    store = TestBed.inject(RecipeDetailsStore);
  });

  it('should load recipe by valid id and compute total time', () => {
    store.loadByParam('1');

    expect(recipesServiceMock.getRecipeById).toHaveBeenCalledWith(1);
    expect(store.recipe()?.name).toBe('Classic Margherita Pizza');
    expect(store.totalTimeMinutes()).toBe(35);
    expect(store.difficultyClass()).toBe('badge--easy');
    expect(store.loading()).toBe(false);
    expect(store.error()).toBeNull();
  });

  it('should set error without calling API for invalid id', () => {
    store.loadByParam('abc');

    expect(recipesServiceMock.getRecipeById).not.toHaveBeenCalled();
    expect(store.error()).toBe('Invalid recipe ID.');
    expect(store.recipe()).toBeNull();
  });

  it('should handle API error and retry the same recipe id', () => {
    recipesServiceMock.getRecipeById.mockReturnValueOnce(throwError(() => new Error('Network')));

    store.loadByParam('7');
    expect(store.error()).toContain('Failed to load this recipe');
    expect(store.loading()).toBe(false);

    recipesServiceMock.getRecipeById.mockReturnValueOnce(of({ id: 7, name: 'Soup' }));
    store.retry();

    expect(recipesServiceMock.getRecipeById).toHaveBeenLastCalledWith(7);
    expect(store.error()).toBeNull();
    expect(store.recipe()?.name).toBe('Soup');
  });
});
