import { ChangeDetectionStrategy, Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ConfirmDialog } from '../../../../shared/components/confirm-dialog/confirm-dialog';
import { ErrorState } from '../../../../shared/components/error-state/error-state';
import { LoadingState } from '../../../../shared/components/loading-state/loading-state';
import { RecipeDetailsStore } from '../../state/recipe-details.store';

@Component({
  selector: 'app-recipe-details',
  imports: [RouterLink, LoadingState, ErrorState, ConfirmDialog],
  providers: [RecipeDetailsStore],
  templateUrl: './recipe-details.html',
  styleUrl: './recipe-details.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RecipeDetails implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly store = inject(RecipeDetailsStore);

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      this.store.loadByParam(params.get('id'));
    });
  }
}
