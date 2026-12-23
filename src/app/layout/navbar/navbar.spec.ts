import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { FavoritesService } from '../../features/favorites/services/favorites.service';
import { Navbar } from './navbar';

describe('Navbar', () => {
  let component: Navbar;
  let fixture: ComponentFixture<Navbar>;
  let favoritesService: FavoritesService;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [Navbar],
      providers: [provideRouter([])],
    }).compileComponents();

    favoritesService = TestBed.inject(FavoritesService);
    fixture = TestBed.createComponent(Navbar);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should render brand, nav links, and favorites heart icon link', () => {
    expect(component).toBeTruthy();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.brand')?.textContent).toContain('Recipe Explorer');
    expect(el.querySelector('nav[aria-label="Primary navigation"]')).not.toBeNull();

    const links = Array.from(el.querySelectorAll('.nav__link')).map((link) =>
      link.textContent?.trim(),
    );
    expect(links).toEqual(['Recipes', 'Meal Planner', 'Add Recipe']);

    const favLink = el.querySelector('.fav-link') as HTMLAnchorElement;
    expect(favLink.getAttribute('href')).toBe('/favorites');
    expect(favLink.getAttribute('aria-label')).toBe('Favorites');
    expect(favLink.querySelector('svg')).not.toBeNull();
    expect(el.querySelector('.fav-link__badge')).toBeNull();
  });

  it('should display favorites count badge when favorites exist', async () => {
    favoritesService.add({ id: 1, name: 'Pasta' });
    await fixture.whenStable();

    const badge = (fixture.nativeElement as HTMLElement).querySelector('.fav-link__badge');
    expect(badge?.textContent?.trim()).toBe('1');
  });

  it('should toggle and close mobile navigation menu', async () => {
    const el = fixture.nativeElement as HTMLElement;
    const toggle = el.querySelector('.menu-toggle') as HTMLButtonElement;
    const nav = el.querySelector('#primary-nav') as HTMLElement;

    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(nav.classList.contains('nav--open')).toBe(false);

    toggle.click();
    await fixture.whenStable();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(nav.classList.contains('nav--open')).toBe(true);

    component.onEscape();
    await fixture.whenStable();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(nav.classList.contains('nav--open')).toBe(false);
  });
});
