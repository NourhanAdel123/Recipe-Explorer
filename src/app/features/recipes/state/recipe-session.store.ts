import { Injectable, signal } from '@angular/core';
import { Recipe } from '../models/recipe.model';

@Injectable({
  providedIn: 'root',
})
export class RecipeSessionStore {
  private readonly addedRecipes = signal<readonly Recipe[]>([]);
  private readonly updatedRecipes = signal<ReadonlyMap<number, Recipe>>(new Map());
  private readonly deletedIds = signal<ReadonlySet<number>>(new Set());

  add(recipe: Recipe): void {
    this.deletedIds.update((current) => {
      if (!current.has(recipe.id)) {
        return current;
      }
      const next = new Set(current);
      next.delete(recipe.id);
      return next;
    });

    this.addedRecipes.update((items) => [recipe, ...items.filter((item) => item.id !== recipe.id)]);
  }

  update(recipe: Recipe): void {
    const addedIndex = this.addedRecipes().findIndex((item) => item.id === recipe.id);
    if (addedIndex !== -1) {
      this.addedRecipes.update((items) =>
        items.map((item) => (item.id === recipe.id ? { ...item, ...recipe } : item)),
      );
      return;
    }

    this.updatedRecipes.update((current) => {
      const next = new Map(current);
      const existing = next.get(recipe.id);
      next.set(recipe.id, existing ? { ...existing, ...recipe } : recipe);
      return next;
    });
  }

  remove(id: number): void {
    this.addedRecipes.update((items) => items.filter((item) => item.id !== id));

    this.updatedRecipes.update((current) => {
      if (!current.has(id)) {
        return current;
      }
      const next = new Map(current);
      next.delete(id);
      return next;
    });

    this.deletedIds.update((current) => {
      if (current.has(id)) {
        return current;
      }
      const next = new Set(current);
      next.add(id);
      return next;
    });
  }

  isDeleted(id: number): boolean {
    return this.deletedIds().has(id);
  }

  getAddedById(id: number): Recipe | undefined {
    return this.addedRecipes().find((item) => item.id === id);
  }

  applyToRecipe(recipe: Recipe): Recipe {
    const updated = this.updatedRecipes().get(recipe.id);
    return updated ? { ...recipe, ...updated } : recipe;
  }

  applyToList(serverRecipes: readonly Recipe[], includeAdded: boolean): Recipe[] {
    const deleted = this.deletedIds();
    const updated = this.updatedRecipes();

    const merged = serverRecipes
      .filter((recipe) => !deleted.has(recipe.id))
      .map((recipe) => {
        const patch = updated.get(recipe.id);
        return patch ? { ...recipe, ...patch } : recipe;
      });

    if (!includeAdded) {
      return merged;
    }

    const existingIds = new Set(merged.map((recipe) => recipe.id));
    const additions = this.addedRecipes().filter((recipe) => !existingIds.has(recipe.id));
    return [...additions, ...merged];
  }

  addedCount(): number {
    return this.addedRecipes().length;
  }

  deletedCount(): number {
    return this.deletedIds().size;
  }
}
