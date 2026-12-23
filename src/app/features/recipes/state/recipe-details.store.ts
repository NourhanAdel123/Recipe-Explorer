import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { catchError, EMPTY, Subject, switchMap, tap } from 'rxjs';
import { ToastService } from '../../../shared/services/toast.service';
import { FavoritesService } from '../../favorites/services/favorites.service';
import { DayOfWeek, DAYS_OF_WEEK, MEAL_SLOTS, MealSlot } from '../../meal-planner/models/meal-plan.model';
import { MealPlannerService } from '../../meal-planner/services/meal-planner.service';
import { Recipe } from '../models/recipe.model';
import { RecipesService } from '../services/recipes.service';
import { RecipeSessionStore } from './recipe-session.store';

@Injectable()
export class RecipeDetailsStore {
  private readonly recipesService = inject(RecipesService);
  private readonly sessionStore = inject(RecipeSessionStore);
  private readonly favoritesService = inject(FavoritesService);
  private readonly mealPlannerService = inject(MealPlannerService);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly loadId$ = new Subject<number>();

  private lastId: number | null = null;

  readonly recipe = signal<Recipe | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly deleteDialogOpen = signal(false);
  readonly deleting = signal(false);
  readonly daysOfWeek = DAYS_OF_WEEK;
  readonly mealSlots = MEAL_SLOTS;
  readonly selectedDay = signal<DayOfWeek | ''>('');
  readonly selectedSlot = signal<MealSlot | ''>('');
  readonly canAddToMealPlan = computed(() => Boolean(this.selectedDay() && this.selectedSlot()));

  readonly isFavorite = computed(() => {
    const current = this.recipe();
    return current ? this.favoritesService.favoriteIds().has(current.id) : false;
  });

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
        this.recipe.set(this.sessionStore.applyToRecipe(recipe));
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

    if (this.sessionStore.isDeleted(id)) {
      this.lastId = null;
      this.recipe.set(null);
      this.loading.set(false);
      this.error.set('This recipe was deleted during this session.');
      return;
    }

    const addedRecipe = this.sessionStore.getAddedById(id);
    if (addedRecipe) {
      this.lastId = id;
      this.loading.set(false);
      this.error.set(null);
      this.recipe.set(addedRecipe);
      return;
    }

    this.loadId$.next(id);
  }

  retry(): void {
    if (this.lastId !== null) {
      this.loadId$.next(this.lastId);
    }
  }

  toggleFavorite(): void {
    const current = this.recipe();
    if (!current) {
      return;
    }

    const added = this.favoritesService.toggle(current);
    this.toastService.info(
      added ? `Added "${current.name}" to favorites.` : `Removed "${current.name}" from favorites.`,
    );
  }

  onSelectedDayChange(day: string): void {
    if (!day) {
      this.selectedDay.set('');
      return;
    }

    if ((DAYS_OF_WEEK as readonly string[]).includes(day)) {
      this.selectedDay.set(day as DayOfWeek);
    }
  }

  onSelectedSlotChange(slot: string): void {
    if (!slot) {
      this.selectedSlot.set('');
      return;
    }

    if ((MEAL_SLOTS as readonly string[]).includes(slot)) {
      this.selectedSlot.set(slot as MealSlot);
    }
  }

  addToMealPlan(): void {
    const current = this.recipe();
    const day = this.selectedDay();
    const slot = this.selectedSlot();
    if (!current || !day || !slot) {
      return;
    }

    this.mealPlannerService.assignMeal(day, slot, current);
    this.toastService.success(`Added "${current.name}" to ${day} (${slot}).`);
  }

  openDeleteDialog(): void {
    if (!this.recipe() || this.deleting()) {
      return;
    }
    this.deleteDialogOpen.set(true);
  }

  closeDeleteDialog(): void {
    if (this.deleting()) {
      return;
    }
    this.deleteDialogOpen.set(false);
  }

  confirmDelete(): void {
    const current = this.recipe();
    if (!current || this.deleting()) {
      return;
    }

    if (this.sessionStore.getAddedById(current.id)) {
      this.sessionStore.remove(current.id);
      this.deleteDialogOpen.set(false);
      this.toastService.success(`"${current.name}" deleted successfully.`);
      void this.router.navigateByUrl('/');
      return;
    }

    this.deleting.set(true);
    this.recipesService
      .deleteRecipe(current.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.sessionStore.remove(current.id);
          this.deleting.set(false);
          this.deleteDialogOpen.set(false);
          this.toastService.success(`"${current.name}" deleted successfully.`);
          void this.router.navigateByUrl('/');
        },
        error: () => {
          this.deleting.set(false);
          this.deleteDialogOpen.set(false);
          this.toastService.error('Failed to delete recipe. Please try again.');
        },
      });
  }
}
