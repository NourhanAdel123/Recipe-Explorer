import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-recipe-search',
  imports: [FormsModule],
  templateUrl: './recipe-search.html',
  styleUrl: './recipe-search.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RecipeSearch {
  readonly value = input('');
  readonly placeholder = input('Search recipes...');

  readonly valueChange = output<string>();
  readonly searchSubmit = output<string>();

  onSubmit(): void {
    this.searchSubmit.emit(this.value().trim());
  }
}
