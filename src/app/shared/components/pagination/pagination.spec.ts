import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { Pagination } from './pagination';

describe('Pagination', () => {
  let component: Pagination;
  let fixture: ComponentFixture<Pagination>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Pagination],
    }).compileComponents();

    fixture = TestBed.createComponent(Pagination);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('currentPage', 1);
    fixture.componentRef.setInput('pageSize', 12);
    fixture.componentRef.setInput('totalItems', 50);
    await fixture.whenStable();
  });

  it('should hide navigation when there is only one page', async () => {
    fixture.componentRef.setInput('totalItems', 10);
    await fixture.whenStable();

    expect((fixture.nativeElement as HTMLElement).querySelector('nav')).toBeNull();
  });

  it('should compute total pages and disable Previous on first page', () => {
    expect(component.totalPages()).toBe(5);

    const prevButton = (fixture.nativeElement as HTMLElement).querySelector(
      'button[aria-label="Previous page"]',
    ) as HTMLButtonElement;
    expect(prevButton.disabled).toBe(true);
  });

  it('should emit pageChange for a valid page and ignore current/out-of-range pages', () => {
    const pageSpy = vi.fn();
    component.pageChange.subscribe(pageSpy);

    component.goToPage(1);
    component.goToPage(0);
    component.goToPage(6);
    expect(pageSpy).not.toHaveBeenCalled();

    component.goToPage(3);
    expect(pageSpy).toHaveBeenCalledWith(3);
  });

  it('should render ellipses for large page counts', async () => {
    fixture.componentRef.setInput('totalItems', 200);
    fixture.componentRef.setInput('currentPage', 8);
    await fixture.whenStable();

    const ellipses = (fixture.nativeElement as HTMLElement).querySelectorAll('.ellipsis');
    expect(ellipses.length).toBe(2);
    expect(component.items()[0]).toEqual({ kind: 'page', value: 1 });
    expect(component.items().at(-1)).toEqual({ kind: 'page', value: 17 });
  });
});
