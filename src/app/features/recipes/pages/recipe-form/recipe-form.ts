import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ErrorState } from '../../../../shared/components/error-state/error-state';
import { LoadingState } from '../../../../shared/components/loading-state/loading-state';
import { ToastService } from '../../../../shared/services/toast.service';
import { MEAL_TYPES } from '../../constants/recipe.constants';
import { CreateRecipePayload, Recipe } from '../../models/recipe.model';
import { RecipesService } from '../../services/recipes.service';
import { RecipeSessionStore } from '../../state/recipe-session.store';

@Component({
  selector: 'app-recipe-form',
  imports: [ReactiveFormsModule, RouterLink, LoadingState, ErrorState],
  templateUrl: './recipe-form.html',
  styleUrl: './recipe-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RecipeForm implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly recipesService = inject(RecipesService);
  private readonly sessionStore = inject(RecipeSessionStore);
  private readonly toastService = inject(ToastService);

  readonly mealTypes = MEAL_TYPES;
  readonly difficulties = ['Easy', 'Medium', 'Hard'] as const;

  readonly editId = signal<number | null>(null);
  readonly loading = signal(false);
  readonly submitting = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly selectedMealTypes = signal<readonly string[]>([]);

  readonly isEditMode = computed(() => this.editId() !== null);
  readonly pageTitle = computed(() => (this.isEditMode() ? 'Edit Recipe' : 'Add Recipe'));
  readonly backLink = computed(() => {
    const id = this.editId();
    return id !== null ? ['/recipes', id] : ['/'];
  });

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    cuisine: ['', [Validators.required]],
    difficulty: ['Easy', [Validators.required]],
    prepTimeMinutes: [15, [Validators.required, Validators.min(1)]],
    cookTimeMinutes: [20, [Validators.required, Validators.min(0)]],
    servings: [4, [Validators.required, Validators.min(1)]],
    caloriesPerServing: [300, [Validators.min(0)]],
    image: [''],
    tagsText: [''],
    ingredientsText: ['', [Validators.required]],
    instructionsText: ['', [Validators.required]],
  });

  ngOnInit(): void {
    const rawId = this.route.snapshot.paramMap.get('id');
    if (rawId === null) {
      return;
    }

    const id = Number(rawId);
    if (!Number.isInteger(id) || id <= 0) {
      this.loadError.set('Invalid recipe ID.');
      return;
    }

    this.editId.set(id);
    this.loadRecipeForEdit(id);
  }

  retryLoad(): void {
    const id = this.editId();
    if (id !== null) {
      this.loadRecipeForEdit(id);
    }
  }

  isMealTypeSelected(mealType: string): boolean {
    return this.selectedMealTypes().includes(mealType);
  }

  toggleMealType(mealType: string, checked: boolean): void {
    this.selectedMealTypes.update((current) => {
      if (checked) {
        return current.includes(mealType) ? current : [...current, mealType];
      }
      return current.filter((item) => item !== mealType);
    });
  }

  onSubmit(): void {
    if (this.submitting()) {
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const payload = this.buildPayload();
    if (payload.ingredients!.length === 0 || payload.instructions!.length === 0) {
      this.form.controls.ingredientsText.markAsTouched();
      this.form.controls.instructionsText.markAsTouched();
      return;
    }

    const id = this.editId();
    if (id === null) {
      this.createRecipe(payload);
    } else {
      this.updateRecipe(id, payload);
    }
  }

  hasError(controlName: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[controlName];
    return control.invalid && (control.touched || control.dirty);
  }

  private loadRecipeForEdit(id: number): void {
    if (this.sessionStore.isDeleted(id)) {
      this.loadError.set('This recipe was deleted during this session.');
      return;
    }

    const added = this.sessionStore.getAddedById(id);
    if (added) {
      this.patchForm(added);
      return;
    }

    this.loading.set(true);
    this.loadError.set(null);

    this.recipesService
      .getRecipeById(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (recipe) => {
          this.patchForm(this.sessionStore.applyToRecipe(recipe));
          this.loading.set(false);
        },
        error: () => {
          this.loadError.set('Failed to load recipe for editing. Please try again.');
          this.loading.set(false);
        },
      });
  }

  private patchForm(recipe: Recipe): void {
    this.form.patchValue({
      name: recipe.name,
      cuisine: recipe.cuisine ?? '',
      difficulty: recipe.difficulty ?? 'Easy',
      prepTimeMinutes: recipe.prepTimeMinutes ?? 15,
      cookTimeMinutes: recipe.cookTimeMinutes ?? 20,
      servings: recipe.servings ?? 4,
      caloriesPerServing: recipe.caloriesPerServing ?? 0,
      image: recipe.image ?? '',
      tagsText: (recipe.tags ?? []).join(', '),
      ingredientsText: (recipe.ingredients ?? []).join('\n'),
      instructionsText: (recipe.instructions ?? []).join('\n'),
    });
    this.selectedMealTypes.set(recipe.mealType ?? []);
  }

  private buildPayload(): CreateRecipePayload {
    const raw = this.form.getRawValue();
    const image = raw.image.trim();
    const tags = raw.tagsText
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
    const ingredients = this.splitLines(raw.ingredientsText);
    const instructions = this.splitLines(raw.instructionsText);

    return {
      name: raw.name.trim(),
      cuisine: raw.cuisine.trim(),
      difficulty: raw.difficulty,
      prepTimeMinutes: Number(raw.prepTimeMinutes),
      cookTimeMinutes: Number(raw.cookTimeMinutes),
      servings: Number(raw.servings),
      caloriesPerServing: Number(raw.caloriesPerServing),
      image: image || undefined,
      tags,
      mealType: [...this.selectedMealTypes()],
      ingredients,
      instructions,
    };
  }

  private createRecipe(payload: CreateRecipePayload): void {
    this.submitting.set(true);

    this.recipesService
      .addRecipe(payload)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          const created: Recipe = {
            ...payload,
            ...response,
            id: response.id || Date.now(),
          };
          this.sessionStore.add(created);
          this.submitting.set(false);
          this.toastService.success(`"${created.name}" added successfully.`);
          void this.router.navigate(['/recipes', created.id]);
        },
        error: () => {
          this.submitting.set(false);
          this.toastService.error('Failed to add recipe. Please try again.');
        },
      });
  }

  private updateRecipe(id: number, payload: CreateRecipePayload): void {
    if (this.sessionStore.getAddedById(id)) {
      this.sessionStore.update({ id, ...payload });
      this.toastService.success(`"${payload.name}" updated successfully.`);
      void this.router.navigate(['/recipes', id]);
      return;
    }

    this.submitting.set(true);

    this.recipesService
      .updateRecipe(id, payload)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          const updated: Recipe = { ...response, ...payload, id };
          this.sessionStore.update(updated);
          this.submitting.set(false);
          this.toastService.success(`"${updated.name}" updated for this session.`);
          void this.router.navigate(['/recipes', id]);
        },
        error: () => {
          this.submitting.set(false);
          this.toastService.error('Failed to update recipe. Please try again.');
        },
      });
  }

  private splitLines(value: string): string[] {
    return value
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
  }
}
