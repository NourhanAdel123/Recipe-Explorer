import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

export type PaginationItem = { kind: 'page'; value: number } | { kind: 'ellipsis'; id: string };

@Component({
  selector: 'app-pagination',
  templateUrl: './pagination.html',
  styleUrl: './pagination.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Pagination {
  readonly currentPage = input.required<number>();
  readonly pageSize = input.required<number>();
  readonly totalItems = input.required<number>();
  readonly disabled = input(false);

  readonly pageChange = output<number>();

  readonly totalPages = computed(() => {
    const size = Math.max(1, this.pageSize());
    return Math.max(1, Math.ceil(this.totalItems() / size));
  });

  readonly hasPrevious = computed(() => this.currentPage() > 1);
  readonly hasNext = computed(() => this.currentPage() < this.totalPages());

  readonly items = computed<readonly PaginationItem[]>(() => {
    const total = this.totalPages();
    const current = Math.min(Math.max(1, this.currentPage()), total);

    if (total <= 7) {
      return Array.from({ length: total }, (_, index) => ({
        kind: 'page' as const,
        value: index + 1,
      }));
    }

    const result: PaginationItem[] = [{ kind: 'page', value: 1 }];
    const start = Math.max(2, current - 1);
    const end = Math.min(total - 1, current + 1);

    if (start > 2) {
      result.push({ kind: 'ellipsis', id: 'start' });
    }

    for (let page = start; page <= end; page++) {
      result.push({ kind: 'page', value: page });
    }

    if (end < total - 1) {
      result.push({ kind: 'ellipsis', id: 'end' });
    }

    result.push({ kind: 'page', value: total });
    return result;
  });

  goToPage(page: number): void {
    if (this.disabled() || page < 1 || page > this.totalPages() || page === this.currentPage()) {
      return;
    }

    this.pageChange.emit(page);
  }
}
