import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { RecipesService } from '../services/recipes.service';
import { RecipeListStore } from './recipe-list.store';
import { RecipeSessionStore } from './recipe-session.store';

describe('RecipeListStore', () => {
  let store: RecipeListStore;
  let recipesServiceMock: {
    getRecipes: ReturnType<typeof vi.fn>;
    getTags: ReturnType<typeof vi.fn>;
    searchRecipes: ReturnType<typeof vi.fn>;
    getRecipesByTag: ReturnType<typeof vi.fn>;
    getRecipesByMealType: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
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

    TestBed.configureTestingModule({
      providers: [RecipeListStore, { provide: RecipesService, useValue: recipesServiceMock }],
    });

    store = TestBed.inject(RecipeListStore);
    store.init();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should load initial recipes and tags', () => {
    expect(recipesServiceMock.getRecipes).toHaveBeenCalledWith({ limit: 12, skip: 0 });
    expect(recipesServiceMock.getTags).toHaveBeenCalledTimes(1);
    expect(store.recipes().length).toBe(1);
    expect(store.tags()).toEqual(['Italian', 'Quick']);
    expect(store.currentPage()).toBe(1);
  });

  it('should debounce search input through the unified pipeline', () => {
    vi.useFakeTimers();

    store.onSearchInputChange('p');
    store.onSearchInputChange('pi');
    store.onSearchInputChange('pizza');

    vi.advanceTimersByTime(349);
    expect(recipesServiceMock.searchRecipes).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(recipesServiceMock.searchRecipes).toHaveBeenCalledTimes(1);
    expect(recipesServiceMock.searchRecipes).toHaveBeenCalledWith('pizza', { limit: 12, skip: 0 });
    expect(store.activeQuery()).toBe('pizza');
    expect(store.recipes()[0].name).toBe('Pizza');
  });

  it('should cancel pending debounced search when submitting immediately', () => {
    vi.useFakeTimers();

    store.onSearchInputChange('pizza');
    store.onSearchSubmit();

    vi.advanceTimersByTime(500);
    expect(recipesServiceMock.searchRecipes).toHaveBeenCalledTimes(1);
    expect(recipesServiceMock.searchRecipes).toHaveBeenCalledWith('pizza', { limit: 12, skip: 0 });
  });

  it('should cancel pending debounced search when selecting a filter', () => {
    vi.useFakeTimers();

    store.onSearchInputChange('pasta');
    store.onTagChange('Italian');

    vi.advanceTimersByTime(500);
    expect(recipesServiceMock.getRecipesByTag).toHaveBeenCalledWith('Italian', {
      limit: 12,
      skip: 0,
    });
    expect(recipesServiceMock.searchRecipes).not.toHaveBeenCalled();
    expect(store.selectedTag()).toBe('Italian');
    expect(store.searchInput()).toBe('');
  });

  it('should reload all recipes when debounced search is cleared', () => {
    vi.useFakeTimers();

    store.onSearchInputChange('pizza');
    vi.advanceTimersByTime(350);
    expect(recipesServiceMock.searchRecipes).toHaveBeenCalledTimes(1);

    recipesServiceMock.getRecipes.mockClear();
    store.onSearchInputChange('   ');
    vi.advanceTimersByTime(350);

    expect(recipesServiceMock.getRecipes).toHaveBeenCalledTimes(1);
    expect(store.activeQuery()).toBe('');
  });

  it('should clear active filters when searching', () => {
    store.onTagChange('Italian');
    expect(store.selectedTag()).toBe('Italian');

    store.searchInput.set('pizza');
    store.onSearchSubmit();

    expect(store.selectedTag()).toBe('');
    expect(store.selectedMealType()).toBe('');
    expect(recipesServiceMock.searchRecipes).toHaveBeenCalledWith('pizza', { limit: 12, skip: 0 });
    expect(store.recipes()[0].name).toBe('Pizza');
  });

  it('should keep stream alive and retry the last request and page after an error', () => {
    recipesServiceMock.getRecipes.mockReturnValueOnce(throwError(() => new Error('Network')));

    store.onPageChange(3);

    expect(store.currentPage()).toBe(3);
    expect(store.error()).toContain('Failed to load recipes');
    expect(store.loading()).toBe(false);

    recipesServiceMock.getRecipes.mockReturnValueOnce(
      of({ recipes: [{ id: 25, name: 'Tacos' }], total: 50, skip: 24, limit: 12 }),
    );
    store.retry();

    expect(recipesServiceMock.getRecipes).toHaveBeenLastCalledWith({ limit: 12, skip: 24 });
    expect(store.error()).toBeNull();
    expect(store.recipes()[0].name).toBe('Tacos');
  });

  it('should pass sortBy and order while preserving the active request', () => {
    store.onTagChange('Italian');
    recipesServiceMock.getRecipesByTag.mockClear();

    store.onSortByChange('rating');
    expect(recipesServiceMock.getRecipesByTag).toHaveBeenCalledWith('Italian', {
      limit: 12,
      skip: 0,
      sortBy: 'rating',
      order: 'asc',
    });

    store.onSortOrderChange('desc');
    expect(recipesServiceMock.getRecipesByTag).toHaveBeenCalledWith('Italian', {
      limit: 12,
      skip: 0,
      sortBy: 'rating',
      order: 'desc',
    });
  });

  it('should not refetch when changing order with no sortBy selected', () => {
    recipesServiceMock.getRecipes.mockClear();

    store.onSortOrderChange('desc');

    expect(store.sortOrder()).toBe('desc');
    expect(recipesServiceMock.getRecipes).not.toHaveBeenCalled();
  });

  it('should paginate while preserving active filter and sort, then reset on filter change', () => {
    store.onTagChange('Italian');
    store.onSortByChange('rating');
    recipesServiceMock.getRecipesByTag.mockClear();
    recipesServiceMock.getRecipesByTag.mockReturnValueOnce(
      of({
        recipes: [{ id: 13, name: 'Risotto' }],
        total: 25,
        skip: 12,
        limit: 12,
      }),
    );

    store.onPageChange(2);
    expect(store.currentPage()).toBe(2);
    expect(store.rangeStart()).toBe(13);
    expect(store.rangeEnd()).toBe(13);
    expect(recipesServiceMock.getRecipesByTag).toHaveBeenCalledWith('Italian', {
      limit: 12,
      skip: 12,
      sortBy: 'rating',
      order: 'asc',
    });

    store.onSortOrderChange('desc');
    expect(store.currentPage()).toBe(1);
    expect(recipesServiceMock.getRecipesByTag).toHaveBeenLastCalledWith('Italian', {
      limit: 12,
      skip: 0,
      sortBy: 'rating',
      order: 'desc',
    });
  });

  it('should reset sorting, client filters, and page when clearing filters', () => {
    store.onSortByChange('name');
    store.onSortOrderChange('desc');
    store.onPageChange(3);
    store.onCuisineChange('Italian');
    store.onDifficultyChange('Easy');
    recipesServiceMock.getRecipes.mockClear();

    store.clearFilters();

    expect(store.currentPage()).toBe(1);
    expect(store.sortBy()).toBe('');
    expect(store.sortOrder()).toBe('asc');
    expect(store.selectedCuisine()).toBe('');
    expect(store.selectedDifficulty()).toBe('');
    expect(recipesServiceMock.getRecipes).toHaveBeenCalledWith({ limit: 12, skip: 0 });
  });

  it('should derive sorted cuisines and difficulties and filter client-side without API calls', () => {
    store.recipes.set([
      { id: 1, name: 'Pasta', cuisine: 'Italian', difficulty: 'Hard' },
      { id: 2, name: 'Tacos', cuisine: 'Mexican', difficulty: 'Easy' },
      { id: 3, name: 'Pizza', cuisine: 'Italian', difficulty: 'Medium' },
    ]);

    expect(store.cuisines()).toEqual(['Italian', 'Mexican']);
    expect(store.difficulties()).toEqual(['Easy', 'Medium', 'Hard']);

    recipesServiceMock.getRecipes.mockClear();
    store.onCuisineChange('Italian');
    expect(store.filteredRecipes().map((r) => r.name)).toEqual(['Pasta', 'Pizza']);

    store.onDifficultyChange('Medium');
    expect(store.filteredRecipes().map((r) => r.name)).toEqual(['Pizza']);
    expect(recipesServiceMock.getRecipes).not.toHaveBeenCalled();
  });

  it('should reset client-side filters when fetching a new server dataset', () => {
    store.onCuisineChange('Italian');
    store.onDifficultyChange('Easy');

    store.onPageChange(2);

    expect(store.selectedCuisine()).toBe('');
    expect(store.selectedDifficulty()).toBe('');
  });

  it('should apply session-added, updated, and deleted recipes to page 1', () => {
    const sessionStore = TestBed.inject(RecipeSessionStore);
    sessionStore.add({ id: 51, name: 'Homemade Ramen' });
    sessionStore.update({ id: 1, name: 'Updated Pasta' });

    store.init();

    expect(store.recipes().map((r) => r.name)).toEqual(['Homemade Ramen', 'Updated Pasta']);
    expect(store.total()).toBe(51);

    sessionStore.remove(1);
    store.init();

    expect(store.recipes().map((r) => r.name)).toEqual(['Homemade Ramen']);
    expect(store.total()).toBe(50);
  });
});
