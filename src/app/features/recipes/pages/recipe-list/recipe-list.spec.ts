import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { RecipeList } from './recipe-list';
import { RecipesService } from '../../services/recipes.service';

describe('RecipeList', () => {
  let component: RecipeList;
  let fixture: ComponentFixture<RecipeList>;
  let recipesServiceMock: {
    getRecipes: ReturnType<typeof vi.fn>;
    getTags: ReturnType<typeof vi.fn>;
    searchRecipes: ReturnType<typeof vi.fn>;
    getRecipesByTag: ReturnType<typeof vi.fn>;
    getRecipesByMealType: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    recipesServiceMock = {
      getRecipes: vi.fn().mockReturnValue(
        of({
          recipes: [{ id: 1, name: 'Pasta' }],
          total: 1,
          skip: 0,
          limit: 12,
        }),
      ),
      getTags: vi.fn().mockReturnValue(of(['Italian', 'Quick'])),
      searchRecipes: vi.fn().mockReturnValue(
        of({
          recipes: [{ id: 2, name: 'Pizza' }],
          total: 1,
          skip: 0,
          limit: 12,
        }),
      ),
      getRecipesByTag: vi.fn().mockReturnValue(of({ recipes: [], total: 0, skip: 0, limit: 12 })),
      getRecipesByMealType: vi
        .fn()
        .mockReturnValue(of({ recipes: [], total: 0, skip: 0, limit: 12 })),
    };

    await TestBed.configureTestingModule({
      imports: [RecipeList],
      providers: [{ provide: RecipesService, useValue: recipesServiceMock }],
    }).compileComponents();

    fixture = TestBed.createComponent(RecipeList);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should create and load initial recipes and tags', () => {
    expect(component).toBeTruthy();
    expect(recipesServiceMock.getRecipes).toHaveBeenCalledTimes(1);
    expect(recipesServiceMock.getTags).toHaveBeenCalledTimes(1);
    expect(component.recipes().length).toBe(1);
    expect(component.tags()).toEqual(['Italian', 'Quick']);
  });

  it('should debounce search input through the unified pipeline', () => {
    vi.useFakeTimers();

    component.onSearchInputChange('p');
    component.onSearchInputChange('pi');
    component.onSearchInputChange('pizza');

    vi.advanceTimersByTime(349);
    expect(recipesServiceMock.searchRecipes).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(recipesServiceMock.searchRecipes).toHaveBeenCalledTimes(1);
    expect(recipesServiceMock.searchRecipes).toHaveBeenCalledWith('pizza', { limit: 12 });
    expect(component.activeQuery()).toBe('pizza');
    expect(component.recipes()[0].name).toBe('Pizza');
  });

  it('should cancel pending debounced search when submitting immediately', () => {
    vi.useFakeTimers();

    component.onSearchInputChange('pizza');
    component.onSearchSubmit();

    vi.advanceTimersByTime(500);
    expect(recipesServiceMock.searchRecipes).toHaveBeenCalledTimes(1);
    expect(recipesServiceMock.searchRecipes).toHaveBeenCalledWith('pizza', { limit: 12 });
  });

  it('should cancel pending debounced search when selecting a filter', () => {
    vi.useFakeTimers();

    component.onSearchInputChange('pasta');
    component.onTagChange('Italian');

    vi.advanceTimersByTime(500);
    expect(recipesServiceMock.getRecipesByTag).toHaveBeenCalledWith('Italian', { limit: 12 });
    expect(recipesServiceMock.searchRecipes).not.toHaveBeenCalled();
    expect(component.selectedTag()).toBe('Italian');
    expect(component.searchInput()).toBe('');
  });

  it('should reload all recipes when debounced search is cleared', () => {
    vi.useFakeTimers();

    component.onSearchInputChange('pizza');
    vi.advanceTimersByTime(350);
    expect(recipesServiceMock.searchRecipes).toHaveBeenCalledTimes(1);

    recipesServiceMock.getRecipes.mockClear();
    component.onSearchInputChange('   ');
    vi.advanceTimersByTime(350);

    expect(recipesServiceMock.getRecipes).toHaveBeenCalledTimes(1);
    expect(component.activeQuery()).toBe('');
  });

  it('should clear active filters when searching', () => {
    component.onTagChange('Italian');
    expect(component.selectedTag()).toBe('Italian');

    component.searchInput.set('pizza');
    component.onSearchSubmit();

    expect(component.selectedTag()).toBe('');
    expect(component.selectedMealType()).toBe('');
    expect(recipesServiceMock.searchRecipes).toHaveBeenCalledWith('pizza', { limit: 12 });
    expect(component.recipes()[0].name).toBe('Pizza');
  });

  it('should keep stream alive and retry the last request after an error', () => {
    recipesServiceMock.searchRecipes.mockReturnValueOnce(throwError(() => new Error('Network')));

    component.searchInput.set('tacos');
    component.onSearchSubmit();

    expect(component.error()).toContain('Failed to search recipes');
    expect(component.loading()).toBe(false);

    recipesServiceMock.searchRecipes.mockReturnValueOnce(
      of({ recipes: [{ id: 3, name: 'Tacos' }], total: 1, skip: 0, limit: 12 }),
    );
    component.retry();

    expect(component.error()).toBeNull();
    expect(component.recipes()[0].name).toBe('Tacos');
  });
});
