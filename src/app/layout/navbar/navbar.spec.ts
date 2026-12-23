import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Navbar } from './navbar';

describe('Navbar', () => {
  let component: Navbar;
  let fixture: ComponentFixture<Navbar>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Navbar],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Navbar);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create and render brand and primary navigation links', () => {
    expect(component).toBeTruthy();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.brand')?.textContent).toContain('Recipe Explorer');
    expect(el.querySelector('nav[aria-label="Primary navigation"]')).not.toBeNull();
    const links = Array.from(el.querySelectorAll('.nav__link')).map((link) =>
      link.textContent?.trim(),
    );
    expect(links).toEqual(['Recipes', 'Favorites', 'Add Recipe']);
  });
});
