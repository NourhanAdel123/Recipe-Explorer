import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ToastService } from '../../../../shared/services/toast.service';
import { RecipeCard } from '../../../recipes/components/recipe-card/recipe-card';
import { Recipe } from '../../../recipes/models/recipe.model';
import { FavoritesService } from '../../services/favorites.service';

@Component({
  selector: 'app-favorites-page',
  imports: [RouterLink, RecipeCard],
  templateUrl: './favorites-page.html',
  styleUrl: './favorites-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FavoritesPage {
  protected readonly favoritesService = inject(FavoritesService);
  private readonly toastService = inject(ToastService);

  removeFavorite(recipe: Recipe): void {
    this.favoritesService.remove(recipe.id);
    this.toastService.info(`Removed "${recipe.name}" from favorites.`);
  }
}
