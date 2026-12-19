import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { ErrorState } from './error-state';

describe('ErrorState', () => {
  let component: ErrorState;
  let fixture: ComponentFixture<ErrorState>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ErrorState],
    }).compileComponents();

    fixture = TestBed.createComponent(ErrorState);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('message', 'Failed to load data.');
    await fixture.whenStable();
  });

  it('should render message with alert role and emit retry on click', () => {
    const retrySpy = vi.fn();
    component.retry.subscribe(retrySpy);

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Failed to load data.');

    const button = el.querySelector('button');
    expect(button).not.toBeNull();
    button?.click();
    expect(retrySpy).toHaveBeenCalledTimes(1);
  });

  it('should hide retry button when showRetry is false', async () => {
    fixture.componentRef.setInput('showRetry', false);
    await fixture.whenStable();

    expect((fixture.nativeElement as HTMLElement).querySelector('button')).toBeNull();
  });
});
