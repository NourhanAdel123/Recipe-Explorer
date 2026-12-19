import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../../environments/environment';
import { Observable } from 'rxjs';
import { DeleteRecipeResponse, Recipe, RecipesResponse } from '../models/recipe.model';

@Injectable({
  providedIn: 'root',
})
export class RecipesService {
  private http = inject(HttpClient);

  private baseUrl = `${environment.apiBaseUrl}`;

  getRecipes(limit: number = 10, skip: number = 0): Observable<RecipesResponse> {
    const params = new HttpParams().set('limit', limit).set('skip', skip);

    return this.http.get<RecipesResponse>(this.baseUrl, { params });
  }

  getRecipeById(id: number): Observable<Recipe> {
    return this.http.get<Recipe>(`${this.baseUrl}/${id}`);
  }

  searchRecipe(query: string): Observable<RecipesResponse> {
    const params = new HttpParams().set('q', query.trim());

    return this.http.get<RecipesResponse>(`${this.baseUrl}/search`, { params });
  }

  getTags(): Observable<string[]> {
    return this.http.get<string[]>(`${this.baseUrl}/tags`);
  }

  getRecipesByTag(tag: string): Observable<RecipesResponse> {
    return this.http.get<RecipesResponse>(`${this.baseUrl}/tag/${encodeURIComponent(tag)}`);
  }

  sortRecipes(sortBy: string, order: 'asc' | 'desc' = 'asc'): Observable<RecipesResponse> {
    const params = new HttpParams().set('sortBy', sortBy).set('order', order);

    return this.http.get<RecipesResponse>(this.baseUrl, { params });
  }

  getRecipesByMealType(type: string): Observable<RecipesResponse> {
    return this.http.get<RecipesResponse>(`${this.baseUrl}/meal-type/${encodeURIComponent(type)}`);
  }

  addRecipe(recipe: Partial<Recipe>): Observable<Recipe> {
    return this.http.post<Recipe>(`${this.baseUrl}/add`, recipe);
  }

  updateRecipe(id: number, recipe: Partial<Recipe>): Observable<Recipe> {
    return this.http.patch<Recipe>(`${this.baseUrl}/${id}`, recipe);
  }

  deleteRecipe(id: number): Observable<DeleteRecipeResponse> {
    return this.http.delete<DeleteRecipeResponse>(`${this.baseUrl}/${id}`);
  }
}
