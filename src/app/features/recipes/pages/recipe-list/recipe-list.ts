import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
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
import { ErrorState } from '../../../../shared/components/error-state/error-state';
import { LoadingState } from '../../../../shared/components/loading-state/loading-state';
import { Pagination } from '../../../../shared/components/pagination/pagination';
import { RecipeCard } from '../../components/recipe-card/recipe-card';
import {
  Recipe,
  RecipeQueryParams,
  RecipeSortField,
  RecipesResponse,
  SortOrder,
} from '../../models/recipe.model';
import { RecipesService } from '../../services/recipes.service';

type RecipeListRequest =
  | { kind: 'all' }
  | { kind: 'search'; query: string }
  | { kind: 'tag'; tag: string }
  | { kind: 'mealType'; mealType: string };

interface RecipeListCommand {
  request: RecipeListRequest;
  page: number;
}

const DEFAULT_PAGE_SIZE = 12;
const SEARCH_DEBOUNCE_MS = 350;

@Component({
  selector: 'app-recipe-list',
  imports: [RecipeCard, LoadingState, ErrorState, Pagination, FormsModule],
  templateUrl: './recipe-list.html',
  styleUrl: './recipe-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RecipeList implements OnInit {
  private readonly recipesService = inject(RecipesService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly request$ = new Subject<RecipeListCommand>();
  private readonly searchInput$ = new Subject<string>();

  private lastRequest: RecipeListRequest = { kind: 'all' };

  readonly pageSize = DEFAULT_PAGE_SIZE;

  readonly mealTypes = [
    'Breakfast',
    'Lunch',
    'Dinner',
    'Snack',
    'Dessert',
    'Appetizer',
    'Side Dish',
    'Beverage',
  ] as const;

  readonly sortOptions: readonly { value: RecipeSortField; label: string }[] = [
    { value: 'name', label: 'Name' },
    { value: 'rating', label: 'Rating' },
    { value: 'prepTimeMinutes', label: 'Prep time' },
    { value: 'cookTimeMinutes', label: 'Cook time' },
    { value: 'caloriesPerServing', label: 'Calories' },
  ];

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
  readonly sortBy = signal<RecipeSortField | ''>('');
  readonly sortOrder = signal<SortOrder>('asc');

  readonly hasActiveFilter = computed(() =>
    Boolean(this.activeQuery() || this.selectedTag() || this.selectedMealType() || this.sortBy()),
  );

  readonly rangeStart = computed(() =>
    this.recipes().length === 0 ? 0 : (this.currentPage() - 1) * this.pageSize + 1,
  );

  readonly rangeEnd = computed(() => (this.currentPage() - 1) * this.pageSize + this.recipes().length);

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
        this.recipes.set(response.recipes);
        this.total.set(response.total);
        this.loading.set(false);
      });
  }

  ngOnInit(): void {
    this.loadTags();
    this.dispatch({ kind: 'all' }, 1);
  }

  onSearchInputChange(value: string): void {
    this.searchInput.set(value);
    this.searchInput$.next(value);
  }

  onSearchSubmit(): void {
    const query = this.searchInput().trim();
    this.dispatch(query ? { kind: 'search', query } : { kind: 'all' }, 1);
  }

  onTagChange(tag: string): void {
    this.dispatch(tag ? { kind: 'tag', tag } : { kind: 'all' }, 1);
  }

  onMealTypeChange(mealType: string): void {
    this.dispatch(mealType ? { kind: 'mealType', mealType } : { kind: 'all' }, 1);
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
