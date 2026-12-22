import { TestBed } from '@angular/core/testing';
import { RecipeSessionStore } from './recipe-session.store';

describe('RecipeSessionStore', () => {
  let store: RecipeSessionStore;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    store = TestBed.inject(RecipeSessionStore);
  });

  it('should prepend added recipes when includeAdded is true', () => {
    store.add({ id: 51, name: 'New Recipe' });

    const result = store.applyToList([{ id: 1, name: 'Existing' }], true);
    expect(result.map((r) => r.name)).toEqual(['New Recipe', 'Existing']);
    expect(store.getAddedById(51)?.name).toBe('New Recipe');
    expect(store.applyToList([{ id: 1, name: 'Existing' }], false).length).toBe(1);
  });

  it('should merge updates for both server and added recipes', () => {
    store.add({ id: 51, name: 'Draft' });
    store.update({ id: 51, name: 'Published' });
    store.update({ id: 1, name: 'Edited Pasta' });

    const result = store.applyToList([{ id: 1, name: 'Pasta', cuisine: 'Italian' }], true);
    expect(result[0].name).toBe('Published');
    expect(result[1]).toEqual({ id: 1, name: 'Edited Pasta', cuisine: 'Italian' });
    expect(store.applyToRecipe({ id: 1, name: 'Pasta' }).name).toBe('Edited Pasta');
  });

  it('should hide deleted server recipes and drop deleted added recipes', () => {
    store.add({ id: 51, name: 'Temp' });
    store.remove(51);
    store.remove(2);

    expect(store.isDeleted(2)).toBe(true);
    expect(store.getAddedById(51)).toBeUndefined();

    const result = store.applyToList(
      [
        { id: 1, name: 'Keep' },
        { id: 2, name: 'Remove' },
      ],
      true,
    );
    expect(result.map((r) => r.id)).toEqual([1]);
  });
});
