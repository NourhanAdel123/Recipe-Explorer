import { Component, inject, OnInit, signal } from '@angular/core';

import { RecipesService } from '../../services/recipes.service';
import { Recipe } from '../../models/recipe.model';
import { RecipeCard } from '../../components/recipe-card/recipe-card';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-recipe-list',
  standalone: true,
  imports: [RecipeCard, FormsModule],
  templateUrl: './recipe-list.html',
  styleUrl: './recipe-list.scss',
})
export class RecipeList implements OnInit {
  private recipesService = inject(RecipesService);

  recipes = signal<Recipe[]>([]);
  loading = signal<boolean>(false);
  error = signal<string | null>(null);
  searchQuery = signal('');
  tags: string[] = [];
  selectedTag = '';
  mealTypes: string[] = ['Breakfast', 'Lunch', 'Dinner', 'Snack'];
  selectedMealType = '';

  ngOnInit(): void {
    this.loadTags();
    this.loadRecipes();
  }

  searchRecipes(): void {
    const query = this.searchQuery().trim();

    if (!query) {
      this.loadRecipes();
      return;
    }

    this.loading.set(true);
    this.error.set(null);

    this.recipesService.searchRecipe(query).subscribe({
      next: (response) => {
        this.recipes.set(response.recipes);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Failed to search recipes.');
        this.loading.set(false);
        console.error(err);
      },
    });
  }

  filterByTag(): void {
    if (!this.selectedTag) {
      this.loadRecipes();
      return;
    }

    this.loading.set(true);
    this.error.set(null);

    this.recipesService.getRecipesByTag(this.selectedTag).subscribe({
      next: (response) => {
        this.recipes.set(response.recipes);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Failed to filter recipes.');
        this.loading.set(false);
        console.error(err);
      },
    });
  }

  filterByMealType(): void {
    if (!this.selectedMealType) {
      this.loadRecipes();
      return;
    }

    this.loading.set(true);
    this.error.set(null);

    this.recipesService.getRecipesByMealType(this.selectedMealType).subscribe({
      next: (response) => {
        this.recipes.set(response.recipes);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Failed to filter recipes.');
        this.loading.set(false);
        console.error(err);
      },
    });
  }

  loadRecipes(): void {
    this.loading.set(true);
    this.error.set(null);

    this.recipesService.getRecipes(10, 0).subscribe({
      next: (response) => {
        this.recipes.set(response.recipes);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Something went wrong. Please try again.');
        this.loading.set(false);
        console.error(err);
      },
    });
  }
  loadTags(): void {
    this.recipesService.getTags().subscribe({
      next: (response) => {
        this.tags = response;
      },
      error: (err) => {
        console.error('Failed to load tags', err);
      },
    });
  }
}
