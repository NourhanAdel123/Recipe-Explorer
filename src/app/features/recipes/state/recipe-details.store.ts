import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, EMPTY, Subject, switchMap, tap } from 'rxjs';
import { Recipe } from '../models/recipe.model';
import { RecipesService } from '../services/recipes.service';

@Injectable()
export class RecipeDetailsStore {
  private readonly recipesService = inject(RecipesService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly loadId$ = new Subject<number>();

  private lastId: number | null = null;

  readonly recipe = signal<Recipe | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  readonly totalTimeMinutes = computed(() => {
    const current = this.recipe();
    if (!current) {
      return null;
    }

    const prep = current.prepTimeMinutes ?? 0;
    const cook = current.cookTimeMinutes ?? 0;
    return current.prepTimeMinutes !== undefined || current.cookTimeMinutes !== undefined
      ? prep + cook
      : null;
  });

  readonly difficultyClass = computed(() => {
    const level = this.recipe()?.difficulty?.toLowerCase();
    if (level === 'easy' || level === 'medium' || level === 'hard') {
      return `badge--${level}`;
    }
    return 'badge--default';
  });

  constructor() {
    this.loadId$
      .pipe(
        tap((id) => {
          this.lastId = id;
          this.loading.set(true);
          this.error.set(null);
          this.recipe.set(null);
        }),
        switchMap((id) =>
          this.recipesService.getRecipeById(id).pipe(
            catchError(() => {
              this.error.set('Failed to load this recipe. Please try again.');
              this.loading.set(false);
              return EMPTY;
            }),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((recipe) => {
        this.recipe.set(recipe);
        this.loading.set(false);
      });
  }

  loadByParam(rawId: string | null): void {
    const id = Number(rawId);
    if (!rawId || !Number.isInteger(id) || id <= 0) {
      this.lastId = null;
      this.recipe.set(null);
      this.loading.set(false);
      this.error.set('Invalid recipe ID.');
      return;
    }

    this.loadId$.next(id);
  }

  retry(): void {
    if (this.lastId !== null) {
      this.loadId$.next(this.lastId);
    }
  }
}
