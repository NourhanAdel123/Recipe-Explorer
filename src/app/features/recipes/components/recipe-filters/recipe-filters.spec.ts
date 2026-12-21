import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { RecipeFilters } from './recipe-filters';

describe('RecipeFilters', () => {
  let component: RecipeFilters;
  let fixture: ComponentFixture<RecipeFilters>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RecipeFilters],
    }).compileComponents();

    fixture = TestBed.createComponent(RecipeFilters);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('tags', ['Italian', 'Quick']);
    fixture.componentRef.setInput('mealTypes', ['Dinner']);
    fixture.componentRef.setInput('cuisines', ['Italian']);
    fixture.componentRef.setInput('difficulties', ['Easy']);
    fixture.componentRef.setInput('sortOptions', [{ value: 'rating', label: 'Rating' }]);
    await fixture.whenStable();
  });

  it('should disable sort order when sortBy is empty', () => {
    const orderSelect = (fixture.nativeElement as HTMLElement).querySelector(
      '#sort-order',
    ) as HTMLSelectElement;
    expect(orderSelect.disabled).toBe(true);
  });

  it('should show Clear filters button when hasActiveFilter is true and emit clearFilters', async () => {
    const clearSpy = vi.fn();
    component.clearFilters.subscribe(clearSpy);

    expect((fixture.nativeElement as HTMLElement).querySelector('button')).toBeNull();

    fixture.componentRef.setInput('hasActiveFilter', true);
    await fixture.whenStable();

    const button = (fixture.nativeElement as HTMLElement).querySelector('button');
    expect(button?.textContent).toContain('Clear filters');
    button?.click();
    expect(clearSpy).toHaveBeenCalledTimes(1);
  });
});
