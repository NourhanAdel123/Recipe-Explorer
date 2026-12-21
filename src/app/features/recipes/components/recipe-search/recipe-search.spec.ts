import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { RecipeSearch } from './recipe-search';

describe('RecipeSearch', () => {
  let component: RecipeSearch;
  let fixture: ComponentFixture<RecipeSearch>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RecipeSearch],
    }).compileComponents();

    fixture = TestBed.createComponent(RecipeSearch);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should emit trimmed value on submit', async () => {
    const submitSpy = vi.fn();
    component.searchSubmit.subscribe(submitSpy);

    fixture.componentRef.setInput('value', '  pizza  ');
    await fixture.whenStable();

    component.onSubmit();
    expect(submitSpy).toHaveBeenCalledWith('pizza');
  });

  it('should emit valueChange when user types', () => {
    const changeSpy = vi.fn();
    component.valueChange.subscribe(changeSpy);

    const input = (fixture.nativeElement as HTMLElement).querySelector('input') as HTMLInputElement;
    input.value = 'pasta';
    input.dispatchEvent(new Event('input'));

    expect(changeSpy).toHaveBeenCalledWith('pasta');
  });
});
