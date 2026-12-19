import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LoadingState } from './loading-state';

describe('LoadingState', () => {
  let component: LoadingState;
  let fixture: ComponentFixture<LoadingState>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LoadingState],
    }).compileComponents();

    fixture = TestBed.createComponent(LoadingState);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should render default loading message with status role', () => {
    const el = fixture.nativeElement as HTMLElement;
    const status = el.querySelector('[role="status"]');
    expect(status).not.toBeNull();
    expect(status?.textContent).toContain('Loading...');
  });

  it('should render custom message and compact class', async () => {
    fixture.componentRef.setInput('message', 'Loading recipes...');
    fixture.componentRef.setInput('compact', true);
    await fixture.whenStable();

    const status = (fixture.nativeElement as HTMLElement).querySelector('[role="status"]');
    expect(status?.textContent).toContain('Loading recipes...');
    expect(status?.classList.contains('loading-state--compact')).toBe(true);
  });
});
