import { ChangeDetectionStrategy, Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { ConfirmDialog } from '../../../../shared/components/confirm-dialog/confirm-dialog';
import { ToastService } from '../../../../shared/services/toast.service';
import { Recipe } from '../../../recipes/models/recipe.model';
import { RecipesService } from '../../../recipes/services/recipes.service';
import { RecipeSessionStore } from '../../../recipes/state/recipe-session.store';
import { DayOfWeek, DAYS_OF_WEEK, MEAL_SLOTS, MealSlot } from '../../models/meal-plan.model';
import { MealPlannerService } from '../../services/meal-planner.service';

@Component({
  selector: 'app-meal-planner-page',
  imports: [RouterLink, ConfirmDialog],
  templateUrl: './meal-planner-page.html',
  styleUrl: './meal-planner-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MealPlannerPage implements OnInit {
  private readonly recipesService = inject(RecipesService);
  private readonly sessionStore = inject(RecipeSessionStore);
  private readonly toastService = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly mealPlanner = inject(MealPlannerService);

  readonly days = DAYS_OF_WEEK;
  readonly slots = MEAL_SLOTS;
  readonly availableRecipes = signal<readonly Recipe[]>([]);
  readonly loadingRecipes = signal(false);
  readonly clearDialogOpen = signal(false);

  ngOnInit(): void {
    this.loadingRecipes.set(true);
    this.recipesService
      .getRecipes({ limit: 50, skip: 0 })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          const merged = this.sessionStore.applyToList(response.recipes, true);
          const sorted = [...merged].sort((a, b) =>
            a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }),
          );
          this.availableRecipes.set(sorted);
          this.loadingRecipes.set(false);
        },
        error: () => {
          this.loadingRecipes.set(false);
        },
      });
  }

  onAssign(day: DayOfWeek, slot: MealSlot, rawRecipeId: string): void {
    const id = Number(rawRecipeId);
    if (!rawRecipeId || !Number.isInteger(id)) {
      return;
    }

    const recipe = this.availableRecipes().find((item) => item.id === id);
    if (!recipe) {
      return;
    }

    this.mealPlanner.assignMeal(day, slot, recipe);
    this.toastService.success(`Added "${recipe.name}" to ${day} (${slot}).`);
  }

  onRemove(day: DayOfWeek, slot: MealSlot): void {
    const meal = this.mealPlanner.getMeal(day, slot);
    if (!meal) {
      return;
    }

    this.mealPlanner.removeMeal(day, slot);
    this.toastService.info(`Removed "${meal.name}" from ${day} (${slot}).`);
  }

  openClearDialog(): void {
    this.clearDialogOpen.set(true);
  }

  closeClearDialog(): void {
    this.clearDialogOpen.set(false);
  }

  confirmClearPlan(): void {
    this.mealPlanner.clearPlan();
    this.clearDialogOpen.set(false);
    this.toastService.info('Cleared weekly meal plan.');
  }
}
