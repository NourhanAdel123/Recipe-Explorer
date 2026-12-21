import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Recipe } from '../../models/recipe.model';

@Component({
  selector: 'app-recipe-card',
  imports: [RouterLink],
  templateUrl: './recipe-card.html',
  styleUrl: './recipe-card.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RecipeCard {
  readonly recipe = input.required<Recipe>();

  protected readonly difficultyClass = computed(() => {
    const level = this.recipe().difficulty?.toLowerCase();
    if (level === 'easy' || level === 'medium' || level === 'hard') {
      return `badge--${level}`;
    }
    return 'badge--default';
  });
}
