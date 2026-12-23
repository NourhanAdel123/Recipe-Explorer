import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { ToastService } from '../../../../shared/services/toast.service';
import { RecipesService } from '../../../recipes/services/recipes.service';
import { MealPlannerService } from '../../services/meal-planner.service';
import { MealPlannerPage } from './meal-planner-page';

describe('MealPlannerPage', () => {
  let component: MealPlannerPage;
  let fixture: ComponentFixture<MealPlannerPage>;
  let mealPlanner: MealPlannerService;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [MealPlannerPage],
      providers: [
        provideRouter([]),
        {
          provide: RecipesService,
          useValue: {
            getRecipes: vi.fn().mockReturnValue(
              of({
                recipes: [
                  { id: 2, name: 'Pasta', ingredients: ['Spaghetti'] },
                  { id: 1, name: 'Avocado Toast', ingredients: ['Bread', 'Avocado'] },
                ],
                total: 2,
                skip: 0,
                limit: 50,
              }),
            ),
          },
        },
      ],
    }).compileComponents();

    mealPlanner = TestBed.inject(MealPlannerService);
    fixture = TestBed.createComponent(MealPlannerPage);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  afterEach(() => {
    localStorage.clear();
    TestBed.inject(ToastService).clear();
  });

  it('should render all 7 day rows with 4 meal slots each and grocery empty state', () => {
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('.day-row').length).toBe(7);
    expect(el.querySelectorAll('.meal-cell').length).toBe(28);
    expect(el.textContent).toContain('0 meals planned');
    expect(el.querySelector('.grocery-empty')).not.toBeNull();
  });

  it('should sort recipes alphabetically in the meal dropdown list', () => {
    const el = fixture.nativeElement as HTMLElement;
    const options = Array.from(
      el.querySelectorAll('#select-Monday-Breakfast option'),
    ).map((option) => option.textContent?.trim());
    expect(options).toEqual(['+ Assign', 'Avocado Toast', 'Pasta']);
  });

  it('should assign and remove a recipe for a day and slot and update grocery list', async () => {
    component.onAssign('Monday', 'Breakfast', '1');
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(mealPlanner.getMeal('Monday', 'Breakfast')?.name).toBe('Avocado Toast');
    expect(el.textContent).toContain('1 meal planned');
    expect(el.querySelector('.meal-item__link')?.getAttribute('href')).toBe('/recipes/1');
    expect(el.querySelector('.grocery-list')?.textContent).toContain('Avocado');

    component.onRemove('Monday', 'Breakfast');
    await fixture.whenStable();

    expect(mealPlanner.getMeal('Monday', 'Breakfast')).toBeNull();
    expect(el.textContent).toContain('0 meals planned');
  });
});

