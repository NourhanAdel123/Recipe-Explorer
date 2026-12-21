import { SortOption } from '../models/recipe.model';

export const DEFAULT_PAGE_SIZE = 12;
export const SEARCH_DEBOUNCE_MS = 350;

export const MEAL_TYPES = [
  'Breakfast',
  'Lunch',
  'Dinner',
  'Snack',
  'Dessert',
  'Appetizer',
  'Side Dish',
  'Beverage',
] as const;

export const SORT_OPTIONS: readonly SortOption[] = [
  { value: 'name', label: 'Name' },
  { value: 'rating', label: 'Rating' },
  { value: 'prepTimeMinutes', label: 'Prep time' },
  { value: 'cookTimeMinutes', label: 'Cook time' },
  { value: 'caloriesPerServing', label: 'Calories' },
];

export const DIFFICULTY_ORDER = new Map([
  ['easy', 0],
  ['medium', 1],
  ['hard', 2],
]);

