import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ToastService } from '../../../../shared/services/toast.service';
import { FavoritesService } from '../../services/favorites.service';
import { FavoritesPage } from './favorites-page';

describe('FavoritesPage', () => {
  let fixture: ComponentFixture<FavoritesPage>;
  let favoritesService: FavoritesService;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [FavoritesPage],
      providers: [provideRouter([])],
    }).compileComponents();

    favoritesService = TestBed.inject(FavoritesService);
    fixture = TestBed.createComponent(FavoritesPage);
    await fixture.whenStable();
  });

  afterEach(() => {
    localStorage.clear();
    TestBed.inject(ToastService).clear();
  });

  it('should render empty state with browse link when there are no favorites', () => {
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('No favorite recipes yet');
    expect(el.querySelector('.empty-state a')?.getAttribute('href')).toBe('/');
  });

  it('should render saved recipes and remove one on click', async () => {
    favoritesService.add({ id: 1, name: 'Pasta' });
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('1 saved recipe');
    expect(el.textContent).toContain('Pasta');

    (el.querySelector('.remove-btn') as HTMLButtonElement).click();
    await fixture.whenStable();

    expect(favoritesService.count()).toBe(0);
    expect(el.textContent).toContain('No favorite recipes yet');
  });
});
