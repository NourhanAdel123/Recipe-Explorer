export type SortOrder = 'asc' | 'desc';

export type RecipeSortField =
  | 'name'
  | 'rating'
  | 'prepTimeMinutes'
  | 'cookTimeMinutes'
  | 'caloriesPerServing';

export interface SortOption {
  value: RecipeSortField;
  label: string;
}

export interface Recipe {
  id: number;
  name: string;

  ingredients?: string[];
  instructions?: string[];

  prepTimeMinutes?: number;
  cookTimeMinutes?: number;
  servings?: number;

  difficulty?: string;
  cuisine?: string;

  caloriesPerServing?: number;
  rating?: number;
  reviewCount?: number;

  image?: string;
  tags?: string[];
  mealType?: string[];
}

export interface RecipesResponse {
  recipes: Recipe[];
  total: number;
  skip: number;
  limit: number;
}

export interface DeleteRecipeResponse extends Recipe {
  isDeleted: boolean;
  deletedOn: string;
}

export interface RecipeQueryParams {
  limit?: number;
  skip?: number;
  sortBy?: RecipeSortField;
  order?: SortOrder;
}

export type CreateRecipePayload = Omit<Recipe, 'id'>;
export type UpdateRecipePayload = Partial<Omit<Recipe, 'id'>>;
