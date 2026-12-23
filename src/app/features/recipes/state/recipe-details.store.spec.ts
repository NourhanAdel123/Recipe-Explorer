import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { ToastService } from '../../../shared/services/toast.service';
import { MealPlannerService } from '../../meal-planner/services/meal-planner.service';
import { RecipesService } from '../services/recipes.service';
import { RecipeDetailsStore } from './recipe-details.store';
import { RecipeSessionStore } from './recipe-session.store';

describe('RecipeDetailsStore', () => {
  let store: RecipeDetailsStore;
  let sessionStore: RecipeSessionStore;
  let toastService: ToastService;
  let router: Router;
  let recipesServiceMock: {
    getRecipeById: ReturnType<typeof vi.fn>;
    deleteRecipe: ReturnType<typeof vi.fn>;
  };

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
      deleteRecipe: vi.fn().mockReturnValue(
        of({
          id: 1,
          name: 'Classic Margherita Pizza',
          isDeleted: true,
          deletedOn: '2026-12-22T00:00:00.000Z',
        }),
      ),
    };

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        RecipeDetailsStore,
        { provide: RecipesService, useValue: recipesServiceMock },
      ],
    });

    store = TestBed.inject(RecipeDetailsStore);
    sessionStore = TestBed.inject(RecipeSessionStore);
    toastService = TestBed.inject(ToastService);
    router = TestBed.inject(Router);
    toastService.clear();
  });

  afterEach(() => {
    toastService.clear();
    localStorage.clear();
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

  it('should load session-added recipe without hitting API', () => {
    sessionStore.add({ id: 99, name: 'Session Soup' });

    store.loadByParam('99');

    expect(recipesServiceMock.getRecipeById).not.toHaveBeenCalled();
    expect(store.recipe()?.name).toBe('Session Soup');
  });

  it('should merge session updates on top of fetched recipe', () => {
    sessionStore.update({ id: 1, name: 'Updated Pizza' });

    store.loadByParam('1');

    expect(store.recipe()?.name).toBe('Updated Pizza');
  });

  it('should show deleted error for recipes deleted during the session', () => {
    sessionStore.remove(5);

    store.loadByParam('5');

    expect(recipesServiceMock.getRecipeById).not.toHaveBeenCalled();
    expect(store.error()).toBe('This recipe was deleted during this session.');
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

  it('should delete a recipe, update session store, toast success, and navigate home', () => {
    const navigateSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    store.loadByParam('1');

    store.openDeleteDialog();
    expect(store.deleteDialogOpen()).toBe(true);

    store.confirmDelete();

    expect(recipesServiceMock.deleteRecipe).toHaveBeenCalledWith(1);
    expect(sessionStore.isDeleted(1)).toBe(true);
    expect(store.deleteDialogOpen()).toBe(false);
    expect(toastService.toasts().some((t) => t.variant === 'success')).toBe(true);
    expect(navigateSpy).toHaveBeenCalledWith('/');
  });

  it('should toast error and keep recipe when delete API fails', () => {
    recipesServiceMock.deleteRecipe.mockReturnValueOnce(throwError(() => new Error('Server')));
    store.loadByParam('1');

    store.openDeleteDialog();
    store.confirmDelete();

    expect(sessionStore.isDeleted(1)).toBe(false);
    expect(store.deleting()).toBe(false);
    expect(store.deleteDialogOpen()).toBe(false);
    expect(toastService.toasts().some((t) => t.variant === 'error')).toBe(true);
  });

  it('should require both day and slot before adding a recipe to the meal plan', () => {
    localStorage.clear();
    const mealPlanner = TestBed.inject(MealPlannerService);
    store.loadByParam('1');

    expect(store.canAddToMealPlan()).toBe(false);
    store.addToMealPlan();
    expect(mealPlanner.plannedCount()).toBe(0);

    store.onSelectedDayChange('Tuesday');
    expect(store.canAddToMealPlan()).toBe(false);

    store.onSelectedSlotChange('Lunch');
    expect(store.canAddToMealPlan()).toBe(true);

    store.addToMealPlan();
    expect(mealPlanner.getMeal('Tuesday', 'Lunch')?.name).toBe('Classic Margherita Pizza');
    expect(toastService.toasts().some((t) => t.variant === 'success')).toBe(true);
  });
});
