import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { RecipesService } from '../../services/recipes.service';
import { RecipeList } from './recipe-list';

describe('RecipeList', () => {
  let component: RecipeList;
  let fixture: ComponentFixture<RecipeList>;
  let recipesServiceMock: {
    getRecipes: ReturnType<typeof vi.fn>;
    getTags: ReturnType<typeof vi.fn>;
    searchRecipes: ReturnType<typeof vi.fn>;
    getRecipesByTag: ReturnType<typeof vi.fn>;
    getRecipesByMealType: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    recipesServiceMock = {
      getRecipes: vi.fn().mockReturnValue(
        of({
          recipes: [{ id: 1, name: 'Pasta' }],
          total: 1,
          skip: 0,
          limit: 12,
        }),
      ),
      getTags: vi.fn().mockReturnValue(of(['Italian'])),
      searchRecipes: vi.fn().mockReturnValue(of({ recipes: [], total: 0, skip: 0, limit: 12 })),
      getRecipesByTag: vi.fn().mockReturnValue(of({ recipes: [], total: 0, skip: 0, limit: 12 })),
      getRecipesByMealType: vi
        .fn()
        .mockReturnValue(of({ recipes: [], total: 0, skip: 0, limit: 12 })),
    };

    await TestBed.configureTestingModule({
      imports: [RecipeList],
      providers: [provideRouter([]), { provide: RecipesService, useValue: recipesServiceMock }],
    }).compileComponents();

    fixture = TestBed.createComponent(RecipeList);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should initialize the store and render recipe cards with search and filters', () => {
    expect(component).toBeTruthy();
    expect(recipesServiceMock.getRecipes).toHaveBeenCalledTimes(1);
    expect(recipesServiceMock.getTags).toHaveBeenCalledTimes(1);

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('app-recipe-search')).not.toBeNull();
    expect(el.querySelector('app-recipe-filters')).not.toBeNull();
    expect(el.querySelectorAll('app-recipe-card').length).toBe(1);
    expect(el.textContent).toContain('Pasta');
  });
});
