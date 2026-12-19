import { ComponentFixture, TestBed } from '@angular/core/testing';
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
    }).compileComponents();

    fixture = TestBed.createComponent(RecipeCard);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('recipe', mockRecipe);
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render recipe details', () => {
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Classic Margherita Pizza');
    expect(text).toContain('Italian');
    expect(text).toContain('Easy');
    expect(text).toContain('4.6');
    expect(text).toContain('20 min prep');
  });

  it('should render placeholder when optional image is missing', async () => {
    fixture.componentRef.setInput('recipe', { id: 2, name: 'Minimal Recipe' });
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('img')).toBeNull();
    expect(el.querySelector('.image-placeholder')).not.toBeNull();
    expect(el.textContent).toContain('Minimal Recipe');
  });
});
