import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { ToastService } from '../../../../shared/services/toast.service';
import { RecipesService } from '../../services/recipes.service';
import { RecipeSessionStore } from '../../state/recipe-session.store';
import { RecipeForm } from './recipe-form';

describe('RecipeForm', () => {
  let recipesServiceMock: {
    getRecipeById: ReturnType<typeof vi.fn>;
    addRecipe: ReturnType<typeof vi.fn>;
    updateRecipe: ReturnType<typeof vi.fn>;
  };

  function setup(routeId: string | null) {
    recipesServiceMock = {
      getRecipeById: vi.fn().mockReturnValue(
        of({
          id: 1,
          name: 'Classic Margherita Pizza',
          cuisine: 'Italian',
          difficulty: 'Easy',
          prepTimeMinutes: 20,
          cookTimeMinutes: 15,
          servings: 4,
          caloriesPerServing: 300,
          tags: ['Pizza', 'Italian'],
          mealType: ['Dinner'],
          ingredients: ['Dough', 'Mozzarella'],
          instructions: ['Bake it'],
        }),
      ),
      addRecipe: vi.fn().mockReturnValue(
        of({
          id: 51,
          name: 'Lemon Pasta',
          cuisine: 'Italian',
        }),
      ),
      updateRecipe: vi.fn().mockReturnValue(
        of({
          id: 1,
          name: 'Updated Pizza',
        }),
      ),
    };

    return TestBed.configureTestingModule({
      imports: [RecipeForm],
      providers: [
        provideRouter([]),
        { provide: RecipesService, useValue: recipesServiceMock },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap(routeId ? { id: routeId } : {}),
            },
          },
        },
      ],
    }).compileComponents();
  }

  afterEach(() => {
    TestBed.inject(ToastService).clear();
  });

  it('should submit a new recipe, store it in session, toast, and navigate to details', async () => {
    await setup(null);
    const fixture: ComponentFixture<RecipeForm> = TestBed.createComponent(RecipeForm);
    const component = fixture.componentInstance;
    const router = TestBed.inject(Router);
    const sessionStore = TestBed.inject(RecipeSessionStore);
    const toastService = TestBed.inject(ToastService);
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    await fixture.whenStable();

    expect(component.isEditMode()).toBe(false);
    component.form.patchValue({
      name: 'Lemon Pasta',
      cuisine: 'Italian',
      difficulty: 'Easy',
      prepTimeMinutes: 10,
      cookTimeMinutes: 15,
      servings: 2,
      caloriesPerServing: 400,
      tagsText: 'Quick, Pasta',
      ingredientsText: '200g spaghetti\n1 lemon',
      instructionsText: 'Boil pasta\nToss with lemon',
    });
    component.toggleMealType('Dinner', true);

    component.onSubmit();

    expect(recipesServiceMock.addRecipe).toHaveBeenCalledTimes(1);
    expect(sessionStore.getAddedById(51)?.name).toBe('Lemon Pasta');
    expect(toastService.toasts().some((t) => t.variant === 'success')).toBe(true);
    expect(navigateSpy).toHaveBeenCalledWith(['/recipes', 51]);
  });

  it('should not submit when required fields are invalid', async () => {
    await setup(null);
    const fixture = TestBed.createComponent(RecipeForm);
    const component = fixture.componentInstance;
    await fixture.whenStable();

    component.onSubmit();

    expect(recipesServiceMock.addRecipe).not.toHaveBeenCalled();
    expect(component.hasError('name')).toBe(true);
    expect(component.hasError('ingredientsText')).toBe(true);
  });

  it('should load existing recipe in edit mode and save updates to session store', async () => {
    await setup('1');
    const fixture = TestBed.createComponent(RecipeForm);
    const component = fixture.componentInstance;
    const router = TestBed.inject(Router);
    const sessionStore = TestBed.inject(RecipeSessionStore);
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    await fixture.whenStable();

    expect(component.isEditMode()).toBe(true);
    expect(recipesServiceMock.getRecipeById).toHaveBeenCalledWith(1);
    expect(component.form.controls.name.value).toBe('Classic Margherita Pizza');
    expect(component.isMealTypeSelected('Dinner')).toBe(true);

    component.form.controls.name.setValue('Updated Pizza');
    component.onSubmit();

    expect(recipesServiceMock.updateRecipe).toHaveBeenCalledTimes(1);
    expect(sessionStore.applyToRecipe({ id: 1, name: 'Old' }).name).toBe('Updated Pizza');
    expect(navigateSpy).toHaveBeenCalledWith(['/recipes', 1]);
  });

  it('should toast error when create request fails', async () => {
    await setup(null);
    recipesServiceMock.addRecipe.mockReturnValueOnce(throwError(() => new Error('Server')));

    const fixture = TestBed.createComponent(RecipeForm);
    const component = fixture.componentInstance;
    const toastService = TestBed.inject(ToastService);
    await fixture.whenStable();

    component.form.patchValue({
      name: 'Soup',
      cuisine: 'French',
      ingredientsText: 'Water',
      instructionsText: 'Boil',
    });
    component.onSubmit();

    expect(component.submitting()).toBe(false);
    expect(toastService.toasts().some((t) => t.variant === 'error')).toBe(true);
  });
});
