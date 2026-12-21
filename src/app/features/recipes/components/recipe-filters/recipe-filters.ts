import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RecipeSortField, SortOption, SortOrder } from '../../models/recipe.model';

@Component({
  selector: 'app-recipe-filters',
  imports: [FormsModule],
  templateUrl: './recipe-filters.html',
  styleUrl: './recipe-filters.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RecipeFilters {
  readonly tags = input<readonly string[]>([]);
  readonly mealTypes = input<readonly string[]>([]);
  readonly cuisines = input<readonly string[]>([]);
  readonly difficulties = input<readonly string[]>([]);
  readonly sortOptions = input<readonly SortOption[]>([]);

  readonly selectedTag = input('');
  readonly selectedMealType = input('');
  readonly selectedCuisine = input('');
  readonly selectedDifficulty = input('');
  readonly sortBy = input<RecipeSortField | ''>('');
  readonly sortOrder = input<SortOrder>('asc');
  readonly hasActiveFilter = input(false);

  readonly tagChange = output<string>();
  readonly mealTypeChange = output<string>();
  readonly cuisineChange = output<string>();
  readonly difficultyChange = output<string>();
  readonly sortByChange = output<RecipeSortField | ''>();
  readonly sortOrderChange = output<SortOrder>();
  readonly clearFilters = output<void>();
}
