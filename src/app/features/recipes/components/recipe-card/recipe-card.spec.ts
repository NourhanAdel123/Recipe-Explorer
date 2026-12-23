import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Recipe } from '../../models/recipe.model';
import { RecipeCard } from './recipe-card';

describe('RecipeCard', () => {
  let component: RecipeCard;
  let fixture: ComponentFixture<RecipeCard>;

  const mockRecipe: Recipe = {
    id: 1,
    name: 'Classic Margherita Pizza',
    cuisine: 'Italian',
    difficulty: 'Easy',
    rating: 4.6,
    prepTimeMinutes: 20,
    image: 'https://example.com/pizza.jpg',
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RecipeCard],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(RecipeCard);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('recipe', mockRecipe);
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render recipe details and link to details page', () => {
    const el = fixture.nativeElement as HTMLElement;
    const text = el.textContent ?? '';
    expect(text).toContain('Classic Margherita Pizza');
    expect(text).toContain('Italian');
    expect(text).toContain('Easy');
    expect(text).toContain('4.6');
    expect(text).toContain('20 min prep');
    expect(el.querySelector('a')?.getAttribute('href')).toBe('/recipes/1');
  });

  it('should render placeholder when optional image is missing', async () => {
    fixture.componentRef.setInput('recipe', { id: 2, name: 'Minimal Recipe' });
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('img')).toBeNull();
    expect(el.querySelector('.image-placeholder')).not.toBeNull();
    expect(el.textContent).toContain('Minimal Recipe');
  });

  it('should toggle favorite state when clicking the favorite button', async () => {
    localStorage.clear();
    const button = (fixture.nativeElement as HTMLElement).querySelector(
      '.favorite-btn',
    ) as HTMLButtonElement;
    expect(button.getAttribute('aria-pressed')).toBe('false');

    button.click();
    await fixture.whenStable();
    expect(button.getAttribute('aria-pressed')).toBe('true');

    button.click();
    await fixture.whenStable();
    expect(button.getAttribute('aria-pressed')).toBe('false');
    localStorage.clear();
  });
});
