import { computed, Injectable, signal } from '@angular/core';
import { Recipe } from '../../recipes/models/recipe.model';

const STORAGE_KEY = 'recipe-explorer:favorites';

@Injectable({
  providedIn: 'root',
})
export class FavoritesService {
  private readonly items = signal<readonly Recipe[]>(this.loadFromStorage());

  readonly favorites = this.items.asReadonly();
  readonly count = computed(() => this.items().length);
  readonly favoriteIds = computed(() => new Set(this.items().map((item) => item.id)));

  isFavorite(id: number): boolean {
    return this.favoriteIds().has(id);
  }

  add(recipe: Recipe): void {
    if (this.isFavorite(recipe.id)) {
      return;
    }

    this.save([recipe, ...this.items()]);
  }

  remove(id: number): void {
    const next = this.items().filter((item) => item.id !== id);
    if (next.length === this.items().length) {
      return;
    }

    this.save(next);
  }

  toggle(recipe: Recipe): boolean {
    if (this.isFavorite(recipe.id)) {
      this.remove(recipe.id);
      return false;
    }

    this.add(recipe);
    return true;
  }

  private save(items: readonly Recipe[]): void {
    this.items.set(items);
    this.writeToStorage(items);
  }

  private loadFromStorage(): readonly Recipe[] {
    try {
      const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
      if (!raw) {
        return [];
      }

      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return [];
      }

      return parsed.filter(
        (item): item is Recipe =>
          typeof item === 'object' &&
          item !== null &&
          typeof (item as Recipe).id === 'number' &&
          typeof (item as Recipe).name === 'string',
      );
    } catch {
      return [];
    }
  }

  private writeToStorage(items: readonly Recipe[]): void {
    try {
      globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota or restricted environment errors.
    }
  }
}
