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
          total: 50,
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
    expect(recipesServiceMock.getRecipes).toHaveBeenCalledWith({ limit: 12, skip: 0 });
    expect(recipesServiceMock.getTags).toHaveBeenCalledTimes(1);
    expect(component.recipes().length).toBe(1);
    expect(component.tags()).toEqual(['Italian', 'Quick']);
    expect(component.currentPage()).toBe(1);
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
    expect(recipesServiceMock.searchRecipes).toHaveBeenCalledWith('pizza', { limit: 12, skip: 0 });
    expect(component.activeQuery()).toBe('pizza');
    expect(component.recipes()[0].name).toBe('Pizza');
  });

  it('should cancel pending debounced search when submitting immediately', () => {
    vi.useFakeTimers();

    component.onSearchInputChange('pizza');
    component.onSearchSubmit();

    vi.advanceTimersByTime(500);
    expect(recipesServiceMock.searchRecipes).toHaveBeenCalledTimes(1);
    expect(recipesServiceMock.searchRecipes).toHaveBeenCalledWith('pizza', { limit: 12, skip: 0 });
  });

  it('should cancel pending debounced search when selecting a filter', () => {
    vi.useFakeTimers();

    component.onSearchInputChange('pasta');
    component.onTagChange('Italian');

    vi.advanceTimersByTime(500);
    expect(recipesServiceMock.getRecipesByTag).toHaveBeenCalledWith('Italian', {
      limit: 12,
      skip: 0,
    });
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
    expect(recipesServiceMock.searchRecipes).toHaveBeenCalledWith('pizza', { limit: 12, skip: 0 });
    expect(component.recipes()[0].name).toBe('Pizza');
  });

  it('should keep stream alive and retry the last request and page after an error', () => {
    recipesServiceMock.getRecipes.mockReturnValueOnce(throwError(() => new Error('Network')));

    component.onPageChange(3);

    expect(component.currentPage()).toBe(3);
    expect(component.error()).toContain('Failed to load recipes');
    expect(component.loading()).toBe(false);

    recipesServiceMock.getRecipes.mockReturnValueOnce(
      of({ recipes: [{ id: 25, name: 'Tacos' }], total: 50, skip: 24, limit: 12 }),
    );
    component.retry();

    expect(recipesServiceMock.getRecipes).toHaveBeenLastCalledWith({ limit: 12, skip: 24 });
    expect(component.error()).toBeNull();
    expect(component.recipes()[0].name).toBe('Tacos');
  });

  it('should pass sortBy and order while preserving the active request', () => {
    component.onTagChange('Italian');
    recipesServiceMock.getRecipesByTag.mockClear();

    component.onSortByChange('rating');
    expect(recipesServiceMock.getRecipesByTag).toHaveBeenCalledWith('Italian', {
      limit: 12,
      skip: 0,
      sortBy: 'rating',
      order: 'asc',
    });

    component.onSortOrderChange('desc');
    expect(recipesServiceMock.getRecipesByTag).toHaveBeenCalledWith('Italian', {
      limit: 12,
      skip: 0,
      sortBy: 'rating',
      order: 'desc',
    });
  });

  it('should not refetch when changing order with no sortBy selected', () => {
    recipesServiceMock.getRecipes.mockClear();

    component.onSortOrderChange('desc');

    expect(component.sortOrder()).toBe('desc');
    expect(recipesServiceMock.getRecipes).not.toHaveBeenCalled();
  });

  it('should paginate while preserving active filter and sort, then reset on filter change', () => {
    component.onTagChange('Italian');
    component.onSortByChange('rating');
    recipesServiceMock.getRecipesByTag.mockClear();
    recipesServiceMock.getRecipesByTag.mockReturnValueOnce(
      of({
        recipes: [{ id: 13, name: 'Risotto' }],
        total: 25,
        skip: 12,
        limit: 12,
      }),
    );

    component.onPageChange(2);
    expect(component.currentPage()).toBe(2);
    expect(component.rangeStart()).toBe(13);
    expect(component.rangeEnd()).toBe(13);
    expect(recipesServiceMock.getRecipesByTag).toHaveBeenCalledWith('Italian', {
      limit: 12,
      skip: 12,
      sortBy: 'rating',
      order: 'asc',
    });

    component.onSortOrderChange('desc');
    expect(component.currentPage()).toBe(1);
    expect(recipesServiceMock.getRecipesByTag).toHaveBeenLastCalledWith('Italian', {
      limit: 12,
      skip: 0,
      sortBy: 'rating',
      order: 'desc',
    });
  });

  it('should reset sorting and page when clearing filters', () => {
    component.onSortByChange('name');
    component.onSortOrderChange('desc');
    component.onPageChange(3);
    recipesServiceMock.getRecipes.mockClear();

    component.clearFilters();

    expect(component.currentPage()).toBe(1);
    expect(component.sortBy()).toBe('');
    expect(component.sortOrder()).toBe('asc');
    expect(recipesServiceMock.getRecipes).toHaveBeenCalledWith({ limit: 12, skip: 0 });
  });
});
