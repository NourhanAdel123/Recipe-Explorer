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
import { RecipeCard } from '../../components/recipe-card/recipe-card';
import { Recipe, RecipesResponse } from '../../models/recipe.model';
import { RecipesService } from '../../services/recipes.service';

type RecipeListRequest =
  | { kind: 'all' }
  | { kind: 'search'; query: string }
  | { kind: 'tag'; tag: string }
  | { kind: 'mealType'; mealType: string };

const DEFAULT_PAGE_SIZE = 12;
const SEARCH_DEBOUNCE_MS = 350;

@Component({
  selector: 'app-recipe-list',
  imports: [RecipeCard, LoadingState, ErrorState, FormsModule],
  templateUrl: './recipe-list.html',
  styleUrl: './recipe-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RecipeList implements OnInit {
  private readonly recipesService = inject(RecipesService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly request$ = new Subject<RecipeListRequest>();
  private readonly searchInput$ = new Subject<string>();

  private lastRequest: RecipeListRequest = { kind: 'all' };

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

  readonly recipes = signal<Recipe[]>([]);
  readonly total = signal(0);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly tags = signal<string[]>([]);
  readonly searchInput = signal('');
  readonly activeQuery = signal('');
  readonly selectedTag = signal('');
  readonly selectedMealType = signal('');

  readonly hasActiveFilter = computed(() =>
    Boolean(this.activeQuery() || this.selectedTag() || this.selectedMealType()),
  );

  constructor() {
    const debouncedSearch$ = this.searchInput$.pipe(
      map((value) => value.trim()),
      switchMap((query) =>
        timer(SEARCH_DEBOUNCE_MS).pipe(
          takeUntil(this.request$),
          filter(() => query !== this.activeQuery()),
          map((): RecipeListRequest => (query ? { kind: 'search', query } : { kind: 'all' })),
        ),
      ),
    );

    merge(this.request$, debouncedSearch$)
      .pipe(
        tap((request) => {
          this.syncStateForRequest(request);
          this.lastRequest = request;
          this.loading.set(true);
          this.error.set(null);
        }),
        switchMap((request) =>
          this.fetchRecipes(request).pipe(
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
    this.dispatch({ kind: 'all' });
  }

  onSearchInputChange(value: string): void {
    this.searchInput.set(value);
    this.searchInput$.next(value);
  }

  onSearchSubmit(): void {
    const query = this.searchInput().trim();
    this.dispatch(query ? { kind: 'search', query } : { kind: 'all' });
  }

  onTagChange(tag: string): void {
    this.dispatch(tag ? { kind: 'tag', tag } : { kind: 'all' });
  }

  onMealTypeChange(mealType: string): void {
    this.dispatch(mealType ? { kind: 'mealType', mealType } : { kind: 'all' });
  }

  clearFilters(): void {
    this.searchInput.set('');
    this.dispatch({ kind: 'all' });
  }

  retry(): void {
    this.dispatch(this.lastRequest);
  }

  private dispatch(request: RecipeListRequest): void {
    this.request$.next(request);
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

  private fetchRecipes(request: RecipeListRequest): Observable<RecipesResponse> {
    switch (request.kind) {
      case 'search':
        return this.recipesService.searchRecipes(request.query, { limit: DEFAULT_PAGE_SIZE });
      case 'tag':
        return this.recipesService.getRecipesByTag(request.tag, { limit: DEFAULT_PAGE_SIZE });
      case 'mealType':
        return this.recipesService.getRecipesByMealType(request.mealType, {
          limit: DEFAULT_PAGE_SIZE,
        });
      case 'all':
        return this.recipesService.getRecipes({ limit: DEFAULT_PAGE_SIZE, skip: 0 });
    }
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
