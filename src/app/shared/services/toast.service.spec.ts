import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { ToastService } from './toast.service';

describe('ToastService', () => {
  let service: ToastService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ToastService);
    service.clear();
  });

  afterEach(() => {
    service.clear();
    vi.useRealTimers();
  });

  it('should add success, error, and info toasts and dismiss manually', () => {
    service.success('Saved!', 0);
    service.error('Failed!', 0);
    service.info('FYI', 0);

    expect(service.toasts().map((t) => t.variant)).toEqual(['success', 'error', 'info']);

    const firstId = service.toasts()[0].id;
    service.dismiss(firstId);
    expect(service.toasts().length).toBe(2);
  });

  it('should auto-dismiss toasts after duration', () => {
    vi.useFakeTimers();

    service.success('Created recipe', 2000);
    expect(service.toasts().length).toBe(1);

    vi.advanceTimersByTime(1999);
    expect(service.toasts().length).toBe(1);

    vi.advanceTimersByTime(1);
    expect(service.toasts().length).toBe(0);
  });
});
