import { TestBed } from '@angular/core/testing';
import { MealPlannerService } from './meal-planner.service';

const PLAN_STORAGE_KEY = 'recipe-explorer:meal-plan';
const NOTES_STORAGE_KEY = 'recipe-explorer:meal-plan-notes';

describe('MealPlannerService', () => {
  let service: MealPlannerService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(MealPlannerService);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should assign, replace, remove, clear, and persist meals by day and slot', () => {
    const oatmeal = { id: 1, name: 'Oatmeal', ingredients: ['Oats', 'Milk'] };
    const pasta = { id: 2, name: 'Pasta', ingredients: ['Spaghetti', 'Milk'] };

    expect(service.plannedCount()).toBe(0);

    service.assignMeal('Monday', 'Breakfast', oatmeal);
    service.assignMeal('Monday', 'Dinner', pasta);
    expect(service.getMeal('Monday', 'Breakfast')).toEqual(oatmeal);
    expect(service.getMeal('Monday', 'Dinner')).toEqual(pasta);
    expect(service.plannedCount()).toBe(2);

    const stored = JSON.parse(localStorage.getItem(PLAN_STORAGE_KEY) ?? '{}');
    expect(stored.Monday.Breakfast.name).toBe('Oatmeal');
    expect(stored.Monday.Dinner.name).toBe('Pasta');

    expect(service.groceryItems().map((i) => i.label)).toEqual(['Oats', 'Milk', 'Spaghetti']);

    service.toggleGroceryItem('oats');
    expect(service.groceryItems().find((i) => i.key === 'oats')?.checked).toBe(true);

    service.removeMeal('Monday', 'Breakfast');
    expect(service.getMeal('Monday', 'Breakfast')).toBeNull();
    expect(service.plannedCount()).toBe(1);

    service.clearPlan();
    expect(service.plannedCount()).toBe(0);
    expect(service.groceryItems()).toEqual([]);
  });

  it('should persist notes and load saved meals while ignoring invalid entries', () => {
    localStorage.setItem(
      PLAN_STORAGE_KEY,
      JSON.stringify({
        Tuesday: { Lunch: { id: 5, name: 'Salad' }, BadSlot: 'invalid' },
        Wednesday: 'invalid',
      }),
    );
    localStorage.setItem(NOTES_STORAGE_KEY, 'Buy fresh basil');

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    const freshService = TestBed.inject(MealPlannerService);

    expect(freshService.getMeal('Tuesday', 'Lunch')?.name).toBe('Salad');
    expect(freshService.plannedCount()).toBe(1);
    expect(freshService.notes()).toBe('Buy fresh basil');

    freshService.updateNotes('Prep on Sunday');
    expect(localStorage.getItem(NOTES_STORAGE_KEY)).toBe('Prep on Sunday');
  });
});

