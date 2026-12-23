import { computed, Injectable, signal } from '@angular/core';
import { Recipe } from '../../recipes/models/recipe.model';
import {
  DayOfWeek,
  DayMealSlots,
  DAYS_OF_WEEK,
  GroceryItem,
  MEAL_SLOTS,
  MealSlot,
  WeeklyMealPlan,
} from '../models/meal-plan.model';

const PLAN_STORAGE_KEY = 'recipe-explorer:meal-plan';
const CHECKED_GROCERIES_KEY = 'recipe-explorer:meal-plan-groceries';
const NOTES_STORAGE_KEY = 'recipe-explorer:meal-plan-notes';

@Injectable({
  providedIn: 'root',
})
export class MealPlannerService {
  private readonly state = signal<WeeklyMealPlan>(this.loadPlanFromStorage());
  private readonly checkedKeys = signal<ReadonlySet<string>>(this.loadCheckedFromStorage());
  private readonly notesState = signal<string>(this.loadNotesFromStorage());

  readonly plan = this.state.asReadonly();
  readonly notes = this.notesState.asReadonly();
  readonly days = DAYS_OF_WEEK;
  readonly slots = MEAL_SLOTS;

  readonly plannedCount = computed(() => {
    let count = 0;
    const current = this.state();
    for (const day of this.days) {
      const daySlots = current[day];
      if (!daySlots) {
        continue;
      }
      for (const slot of this.slots) {
        if (daySlots[slot]) {
          count++;
        }
      }
    }
    return count;
  });

  readonly groceryItems = computed<readonly GroceryItem[]>(() => {
    const current = this.state();
    const checked = this.checkedKeys();
    const seen = new Map<string, string>();

    for (const day of this.days) {
      const daySlots = current[day];
      if (!daySlots) {
        continue;
      }
      for (const slot of this.slots) {
        const recipe = daySlots[slot];
        for (const ingredient of recipe?.ingredients ?? []) {
          const trimmed = ingredient.trim();
          if (!trimmed) {
            continue;
          }
          const key = trimmed.toLowerCase();
          if (!seen.has(key)) {
            seen.set(key, trimmed);
          }
        }
      }
    }

    return Array.from(seen.entries()).map(([key, label]) => ({
      key,
      label,
      checked: checked.has(key),
    }));
  });

  getMeal(day: DayOfWeek, slot: MealSlot): Recipe | null {
    return this.state()[day]?.[slot] ?? null;
  }

  assignMeal(day: DayOfWeek, slot: MealSlot, recipe: Recipe): void {
    const current = this.state();
    const nextDay: DayMealSlots = {
      ...current[day],
      [slot]: recipe,
    };
    this.savePlan({
      ...current,
      [day]: nextDay,
    });
  }

  removeMeal(day: DayOfWeek, slot: MealSlot): void {
    const current = this.state();
    const existingDay = current[day];
    if (!existingDay?.[slot]) {
      return;
    }

    const nextDay: DayMealSlots = { ...existingDay };
    delete nextDay[slot];

    const nextPlan: WeeklyMealPlan = { ...current };
    const hasRemaining = this.slots.some((key) => nextDay[key] !== undefined);
    if (hasRemaining) {
      nextPlan[day] = nextDay;
    } else {
      delete nextPlan[day];
    }

    this.savePlan(nextPlan);
  }

  clearPlan(): void {
    this.savePlan({});
    this.checkedKeys.set(new Set());
    this.writeStorage(CHECKED_GROCERIES_KEY, JSON.stringify([]));
  }

  toggleGroceryItem(key: string): void {
    this.checkedKeys.update((current) => {
      const next = new Set(current);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      this.writeStorage(CHECKED_GROCERIES_KEY, JSON.stringify([...next]));
      return next;
    });
  }

  updateNotes(value: string): void {
    this.notesState.set(value);
    this.writeStorage(NOTES_STORAGE_KEY, value);
  }

  private savePlan(plan: WeeklyMealPlan): void {
    this.state.set(plan);
    this.writeStorage(PLAN_STORAGE_KEY, JSON.stringify(plan));
  }

  private isValidRecipe(value: unknown): value is Recipe {
    return (
      typeof value === 'object' &&
      value !== null &&
      typeof (value as Recipe).id === 'number' &&
      typeof (value as Recipe).name === 'string'
    );
  }

  private loadPlanFromStorage(): WeeklyMealPlan {
    try {
      const raw = globalThis.localStorage?.getItem(PLAN_STORAGE_KEY);
      if (!raw) {
        return {};
      }

      const parsed: unknown = JSON.parse(raw);
      if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
        return {};
      }

      const record = parsed as Record<string, unknown>;
      const valid: WeeklyMealPlan = {};

      for (const day of DAYS_OF_WEEK) {
        const entry = record[day];
        if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) {
          continue;
        }

        // Support migrating legacy single-recipe-per-day objects into Dinner slot
        if (this.isValidRecipe(entry)) {
          valid[day] = { Dinner: entry };
          continue;
        }

        const slotRecord = entry as Record<string, unknown>;
        const daySlots: DayMealSlots = {};
        let hasSlot = false;

        for (const slot of MEAL_SLOTS) {
          const meal = slotRecord[slot];
          if (this.isValidRecipe(meal)) {
            daySlots[slot] = meal;
            hasSlot = true;
          }
        }

        if (hasSlot) {
          valid[day] = daySlots;
        }
      }

      return valid;
    } catch {
      return {};
    }
  }

  private loadCheckedFromStorage(): ReadonlySet<string> {
    try {
      const raw = globalThis.localStorage?.getItem(CHECKED_GROCERIES_KEY);
      if (!raw) {
        return new Set();
      }
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return new Set();
      }
      return new Set(parsed.filter((item): item is string => typeof item === 'string'));
    } catch {
      return new Set();
    }
  }

  private loadNotesFromStorage(): string {
    try {
      return globalThis.localStorage?.getItem(NOTES_STORAGE_KEY) ?? '';
    } catch {
      return '';
    }
  }

  private writeStorage(key: string, value: string): void {
    try {
      globalThis.localStorage?.setItem(key, value);
    } catch {
      // Ignore storage quota or restricted environment errors.
    }
  }
}

