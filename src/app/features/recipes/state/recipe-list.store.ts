import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  catchError,
  EMPTY,
  filter,
  map,
  merge,
  Observable,
  Subject,
  switchMap,
  takeUntil,
  tap,
  timer,
} from 'rxjs';
import {
  DEFAULT_PAGE_SIZE,
  DIFFICULTY_ORDER,
  MEAL_TYPES,
  SEARCH_DEBOUNCE_MS,
  SORT_OPTIONS,
} from '../constants/recipe.constants';
import {
  Recipe,
  RecipeQueryParams,
  RecipeSortField,
  RecipesResponse,
  SortOrder,
} from '../models/recipe.model';
import { RecipesService } from '../services/recipes.service';
import { RecipeSessionStore } from './recipe-session.store';

type RecipeListRequest =
  | { kind: 'all' }
  | { kind: 'search'; query: string }
  | { kind: 'tag'; tag: string }
  | { kind: 'mealType'; mealType: string };

interface RecipeListCommand {
  request: RecipeListRequest;
  page: number;
}

@Injectable()
export class RecipeListStore {
  private readonly recipesService = inject(RecipesService);
  private readonly sessionStore = inject(RecipeSessionStore);
  private readonly destroyRef = inject(DestroyRef);
  private readonly request$ = new Subject<RecipeListCommand>();
  private readonly searchInput$ = new Subject<string>();

  private lastRequest: RecipeListRequest = { kind: 'all' };

  readonly pageSize = DEFAULT_PAGE_SIZE;
  readonly mealTypes = MEAL_TYPES;
  readonly sortOptions = SORT_OPTIONS;

  readonly recipes = signal<Recipe[]>([]);
  readonly total = signal(0);
  readonly currentPage = signal(1);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly tags = signal<string[]>([]);
  readonly searchInput = signal('');
  readonly activeQuery = signal('');
  readonly selectedTag = signal('');
  readonly selectedMealType = signal('');
  readonly selectedCuisine = signal('');
  readonly selectedDifficulty = signal('');
  readonly sortBy = signal<RecipeSortField | ''>('');
  readonly sortOrder = signal<SortOrder>('asc');

  readonly cuisines = computed(() =>
    [...new Set(this.recipes().map((r) => r.cuisine).filter((c): c is string => Boolean(c)))].sort(
      (a, b) => a.localeCompare(b),
    ),
  );

  readonly difficulties = computed(() =>
    [
      ...new Set(this.recipes().map((r) => r.difficulty).filter((d): d is string => Boolean(d))),
    ].sort((a, b) => {
      const rankA = DIFFICULTY_ORDER.get(a.toLowerCase()) ?? Number.MAX_SAFE_INTEGER;
      const rankB = DIFFICULTY_ORDER.get(b.toLowerCase()) ?? Number.MAX_SAFE_INTEGER;
      return rankA !== rankB ? rankA - rankB : a.localeCompare(b);
    }),
  );

  readonly filteredRecipes = computed(() => {
    const cuisine = this.selectedCuisine();
    const difficulty = this.selectedDifficulty();

    return this.recipes().filter(
      (recipe) =>
        (!cuisine || recipe.cuisine === cuisine) &&
        (!difficulty || recipe.difficulty === difficulty),
    );
  });

  readonly hasClientFilter = computed(() =>
    Boolean(this.selectedCuisine() || this.selectedDifficulty()),
  );

  readonly hasActiveFilter = computed(() =>
    Boolean(
      this.activeQuery() ||
        this.selectedTag() ||
        this.selectedMealType() ||
        this.sortBy() ||
        this.hasClientFilter(),
    ),
  );

  readonly rangeStart = computed(() =>
    this.recipes().length === 0 ? 0 : (this.currentPage() - 1) * this.pageSize + 1,
  );

  readonly rangeEnd = computed(
    () => (this.currentPage() - 1) * this.pageSize + this.recipes().length,
  );

  constructor() {
    const debouncedSearch$ = this.searchInput$.pipe(
      map((value) => value.trim()),
      switchMap((query) =>
        timer(SEARCH_DEBOUNCE_MS).pipe(
          takeUntil(this.request$),
          filter(() => query !== this.activeQuery()),
          map(
            (): RecipeListCommand => ({
              request: query ? { kind: 'search', query } : { kind: 'all' },
              page: 1,
            }),
          ),
        ),
      ),
    );

    merge(this.request$, debouncedSearch$)
      .pipe(
        tap(({ request, page }) => {
          this.syncStateForRequest(request);
          this.selectedCuisine.set('');
          this.selectedDifficulty.set('');
          this.currentPage.set(page);
          this.lastRequest = request;
          this.loading.set(true);
          this.error.set(null);
        }),
        switchMap(({ request, page }) =>
          this.fetchRecipes(request, page).pipe(
            catchError(() => {
              this.error.set(this.getErrorMessage(request));
              this.loading.set(false);
              return EMPTY;
            }),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((response) => {
        const includeAdded = this.lastRequest.kind === 'all' && this.currentPage() === 1;
        this.recipes.set(this.sessionStore.applyToList(response.recipes, includeAdded));

        const adjustedTotal =
          this.lastRequest.kind === 'all'
            ? Math.max(
                0,
                response.total + this.sessionStore.addedCount() - this.sessionStore.deletedCount(),
              )
            : response.total;
        this.total.set(adjustedTotal);
        this.loading.set(false);
      });
  }

  init(): void {
    this.loadTags();
    this.dispatch({ kind: 'all' }, 1);
  }

  onSearchInputChange(value: string): void {
    this.searchInput.set(value);
    this.searchInput$.next(value);
  }

  onSearchSubmit(submittedQuery?: string): void {
    const query = (submittedQuery ?? this.searchInput()).trim();
    this.dispatch(query ? { kind: 'search', query } : { kind: 'all' }, 1);
  }

  onTagChange(tag: string): void {
    this.dispatch(tag ? { kind: 'tag', tag } : { kind: 'all' }, 1);
  }

  onMealTypeChange(mealType: string): void {
    this.dispatch(mealType ? { kind: 'mealType', mealType } : { kind: 'all' }, 1);
  }

  onCuisineChange(cuisine: string): void {
    this.selectedCuisine.set(cuisine);
  }

  onDifficultyChange(difficulty: string): void {
    this.selectedDifficulty.set(difficulty);
  }

  onSortByChange(sortBy: RecipeSortField | ''): void {
    this.sortBy.set(sortBy);
    this.dispatch(this.lastRequest, 1);
  }

  onSortOrderChange(order: SortOrder): void {
    this.sortOrder.set(order);
    if (this.sortBy()) {
      this.dispatch(this.lastRequest, 1);
    }
  }

  onPageChange(page: number): void {
    this.dispatch(this.lastRequest, page);
  }

  clearFilters(): void {
    this.searchInput.set('');
    this.selectedCuisine.set('');
    this.selectedDifficulty.set('');
    this.sortBy.set('');
    this.sortOrder.set('asc');
    this.dispatch({ kind: 'all' }, 1);
  }

  retry(): void {
    this.dispatch(this.lastRequest, this.currentPage());
  }

  private dispatch(request: RecipeListRequest, page: number): void {
    this.request$.next({ request, page });
  }

  private syncStateForRequest(request: RecipeListRequest): void {
    switch (request.kind) {
      case 'search':
        this.activeQuery.set(request.query);
        this.selectedTag.set('');
        this.selectedMealType.set('');
        break;
      case 'tag':
        this.searchInput.set('');
        this.activeQuery.set('');
        this.selectedMealType.set('');
        this.selectedTag.set(request.tag);
        break;
      case 'mealType':
        this.searchInput.set('');
        this.activeQuery.set('');
        this.selectedTag.set('');
        this.selectedMealType.set(request.mealType);
        break;
      case 'all':
        this.activeQuery.set('');
        this.selectedTag.set('');
        this.selectedMealType.set('');
        break;
    }
  }

  private fetchRecipes(request: RecipeListRequest, page: number): Observable<RecipesResponse> {
    const query = this.buildQueryParams(page);

    switch (request.kind) {
      case 'search':
        return this.recipesService.searchRecipes(request.query, query);
      case 'tag':
        return this.recipesService.getRecipesByTag(request.tag, query);
      case 'mealType':
        return this.recipesService.getRecipesByMealType(request.mealType, query);
      case 'all':
        return this.recipesService.getRecipes(query);
    }
  }

  private buildQueryParams(page: number): RecipeQueryParams {
    const params: RecipeQueryParams = {
      limit: this.pageSize,
      skip: (page - 1) * this.pageSize,
    };

    const sortBy = this.sortBy();
    if (sortBy) {
      params.sortBy = sortBy;
      params.order = this.sortOrder();
    }

    return params;
  }

  private getErrorMessage(request: RecipeListRequest): string {
    switch (request.kind) {
      case 'search':
        return 'Failed to search recipes. Please try again.';
      case 'tag':
      case 'mealType':
        return 'Failed to filter recipes. Please try again.';
      case 'all':
        return 'Failed to load recipes. Please try again.';
    }
  }

  private loadTags(): void {
    this.recipesService
      .getTags()
      .pipe(
        catchError(() => EMPTY),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((tags) => this.tags.set(tags));
  }
}

