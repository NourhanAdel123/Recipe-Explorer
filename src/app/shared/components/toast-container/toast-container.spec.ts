import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ToastService } from '../../services/toast.service';
import { ToastContainer } from './toast-container';

describe('ToastContainer', () => {
  let fixture: ComponentFixture<ToastContainer>;
  let toastService: ToastService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ToastContainer],
    }).compileComponents();

    toastService = TestBed.inject(ToastService);
    toastService.clear();
    fixture = TestBed.createComponent(ToastContainer);
    await fixture.whenStable();
  });

  afterEach(() => {
    toastService.clear();
  });

  it('should render toasts with appropriate roles and dismiss on click', async () => {
    toastService.success('Recipe saved', 0);
    toastService.error('Delete failed', 0);
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[role="status"]')?.textContent).toContain('Recipe saved');
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Delete failed');

    (el.querySelector('.toast__close') as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(toastService.toasts().length).toBe(1);
  });
});
