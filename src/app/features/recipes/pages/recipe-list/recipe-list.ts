import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { ErrorState } from '../../../../shared/components/error-state/error-state';
import { LoadingState } from '../../../../shared/components/loading-state/loading-state';
import { Pagination } from '../../../../shared/components/pagination/pagination';
import { RecipeCard } from '../../components/recipe-card/recipe-card';
import { RecipeFilters } from '../../components/recipe-filters/recipe-filters';
import { RecipeSearch } from '../../components/recipe-search/recipe-search';
import { RecipeListStore } from '../../state/recipe-list.store';

@Component({
  selector: 'app-recipe-list',
  imports: [RecipeSearch, RecipeFilters, RecipeCard, LoadingState, ErrorState, Pagination],
  providers: [RecipeListStore],
  templateUrl: './recipe-list.html',
  styleUrl: './recipe-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RecipeList implements OnInit {
  protected readonly store = inject(RecipeListStore);

  ngOnInit(): void {
    this.store.init();
  }
}
