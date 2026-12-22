import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { ConfirmDialog } from './confirm-dialog';

describe('ConfirmDialog', () => {
  let component: ConfirmDialog;
  let fixture: ComponentFixture<ConfirmDialog>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ConfirmDialog],
    }).compileComponents();

    fixture = TestBed.createComponent(ConfirmDialog);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('message', 'Are you sure you want to delete this recipe?');
    await fixture.whenStable();
  });

  it('should not render when closed', () => {
    expect((fixture.nativeElement as HTMLElement).querySelector('[role="alertdialog"]')).toBeNull();
  });

  it('should emit confirm and cancel when open', async () => {
    const confirmSpy = vi.fn();
    const cancelSpy = vi.fn();
    component.confirm.subscribe(confirmSpy);
    component.cancel.subscribe(cancelSpy);

    fixture.componentRef.setInput('open', true);
    await fixture.whenStable();

    const buttons = (fixture.nativeElement as HTMLElement).querySelectorAll('button');
    buttons[0].click();
    buttons[1].click();

    expect(cancelSpy).toHaveBeenCalledTimes(1);
    expect(confirmSpy).toHaveBeenCalledTimes(1);
  });

  it('should close on Escape only when not busy', async () => {
    const cancelSpy = vi.fn();
    component.cancel.subscribe(cancelSpy);

    fixture.componentRef.setInput('open', true);
    fixture.componentRef.setInput('busy', true);
    await fixture.whenStable();

    component.onEscape();
    expect(cancelSpy).not.toHaveBeenCalled();

    fixture.componentRef.setInput('busy', false);
    await fixture.whenStable();

    component.onEscape();
    expect(cancelSpy).toHaveBeenCalledTimes(1);
  });
});
