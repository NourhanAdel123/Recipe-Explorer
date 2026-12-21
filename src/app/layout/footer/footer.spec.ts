import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Footer } from './footer';

describe('Footer', () => {
  let component: Footer;
  let fixture: ComponentFixture<Footer>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Footer],
    }).compileComponents();

    fixture = TestBed.createComponent(Footer);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should render brand, API link, and current year', () => {
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Recipe Explorer');
    expect(el.textContent).toContain(String(component.currentYear));
    expect(el.querySelector('a')?.getAttribute('href')).toBe('https://dummyjson.com/docs/recipes');
  });
});
