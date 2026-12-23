import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ToastService } from '../../../../shared/services/toast.service';
import { FavoritesService } from '../../../favorites/services/favorites.service';
import { Recipe } from '../../models/recipe.model';

@Component({
  selector: 'app-recipe-card',
  imports: [RouterLink],
  templateUrl: './recipe-card.html',
  styleUrl: './recipe-card.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RecipeCard {
  private readonly favoritesService = inject(FavoritesService);
  private readonly toastService = inject(ToastService);

  readonly recipe = input.required<Recipe>();

  protected readonly isFavorite = computed(() =>
    this.favoritesService.favoriteIds().has(this.recipe().id),
  );

  protected readonly difficultyClass = computed(() => {
    const level = this.recipe().difficulty?.toLowerCase();
    if (level === 'easy' || level === 'medium' || level === 'hard') {
      return `badge--${level}`;
    }
    return 'badge--default';
  });

  protected toggleFavorite(event: Event): void {
    event.preventDefault();
    event.stopPropagation();

    const current = this.recipe();
    const added = this.favoritesService.toggle(current);
    this.toastService.info(
      added
        ? `Added "${current.name}" to favorites.`
        : `Removed "${current.name}" from favorites.`,
    );
  }
}
