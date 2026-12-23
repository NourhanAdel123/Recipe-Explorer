import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject, of } from 'rxjs';
import { vi } from 'vitest';
import { RecipesService } from '../../services/recipes.service';
import { RecipeDetails } from './recipe-details';

describe('RecipeDetails', () => {
  let component: RecipeDetails;
  let fixture: ComponentFixture<RecipeDetails>;
  let paramMap$: BehaviorSubject<ReturnType<typeof convertToParamMap>>;
  let recipesServiceMock: { getRecipeById: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    paramMap$ = new BehaviorSubject(convertToParamMap({ id: '1' }));
    recipesServiceMock = {
      getRecipeById: vi.fn().mockReturnValue(
        of({
          id: 1,
          name: 'Classic Margherita Pizza',
          cuisine: 'Italian',
          difficulty: 'Easy',
          rating: 4.6,
          reviewCount: 98,
          prepTimeMinutes: 20,
          cookTimeMinutes: 15,
          servings: 4,
          caloriesPerServing: 300,
          mealType: ['Dinner'],
          tags: ['Pizza', 'Italian'],
          ingredients: ['Pizza dough', 'Mozzarella'],
          instructions: ['Preheat oven', 'Bake for 15 minutes'],
        }),
      ),
    };

    await TestBed.configureTestingModule({
      imports: [RecipeDetails],
      providers: [
        provideRouter([]),
        { provide: RecipesService, useValue: recipesServiceMock },
        { provide: ActivatedRoute, useValue: { paramMap: paramMap$.asObservable() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(RecipeDetails);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should render full recipe details, ingredients, and instructions', () => {
    expect(component).toBeTruthy();
    const el = fixture.nativeElement as HTMLElement;
    const text = el.textContent ?? '';

    expect(text).toContain('Classic Margherita Pizza');
    expect(text).toContain('Italian');
    expect(text).toContain('Easy');
    expect(text).toContain('20 min');
    expect(text).toContain('15 min');
    expect(text).toContain('35 min');
    expect(text).toContain('Pizza dough');
    expect(text).toContain('Bake for 15 minutes');
    expect(el.querySelector('.back-link')?.getAttribute('href')).toBe('/');
    expect(el.querySelector('#meal-plan-day')).not.toBeNull();
    expect(el.querySelector('#meal-plan-slot')).not.toBeNull();
    const addMealBtn = el.querySelector('.meal-plan-control button') as HTMLButtonElement;
    expect(addMealBtn.disabled).toBe(true);
    expect(el.querySelector('.actions a')?.getAttribute('href')).toBe('/recipes/1/edit');
    const actionButtons = Array.from(el.querySelectorAll('.actions button')).map((btn) =>
      btn.textContent?.trim(),
    );
    expect(actionButtons[0]).toContain('Add to favorites');
    expect(actionButtons[1]).toContain('Delete recipe');
  });
});
