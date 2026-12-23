import { Recipe } from '../../recipes/models/recipe.model';

export const DAYS_OF_WEEK = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

export const MEAL_SLOTS = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'] as const;

export type DayOfWeek = (typeof DAYS_OF_WEEK)[number];
export type MealSlot = (typeof MEAL_SLOTS)[number];

export type DayMealSlots = Partial<Record<MealSlot, Recipe>>;
export type WeeklyMealPlan = Partial<Record<DayOfWeek, DayMealSlots>>;

export interface GroceryItem {
  key: string;
  label: string;
  checked: boolean;
}
