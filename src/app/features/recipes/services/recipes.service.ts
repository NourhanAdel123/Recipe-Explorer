import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  CreateRecipePayload,
  DeleteRecipeResponse,
  Recipe,
  RecipeQueryParams,
  RecipesResponse,
  UpdateRecipePayload,
} from '../models/recipe.model';

@Injectable({
  providedIn: 'root',
})
export class RecipesService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/recipes`;

  getRecipes(query: RecipeQueryParams = {}): Observable<RecipesResponse> {
    const params = this.buildParams(query);
    return this.http.get<RecipesResponse>(this.baseUrl, { params });
  }

  getRecipeById(id: number): Observable<Recipe> {
    return this.http.get<Recipe>(`${this.baseUrl}/${id}`);
  }

  searchRecipes(term: string, query: RecipeQueryParams = {}): Observable<RecipesResponse> {
    const params = this.buildParams(query).set('q', term.trim());
    return this.http.get<RecipesResponse>(`${this.baseUrl}/search`, { params });
  }

  getTags(): Observable<string[]> {
    return this.http.get<string[]>(`${this.baseUrl}/tags`);
  }

  getRecipesByTag(tag: string, query: RecipeQueryParams = {}): Observable<RecipesResponse> {
    const params = this.buildParams(query);
    return this.http.get<RecipesResponse>(`${this.baseUrl}/tag/${encodeURIComponent(tag)}`, {
      params,
    });
  }

  getRecipesByMealType(type: string, query: RecipeQueryParams = {}): Observable<RecipesResponse> {
    const params = this.buildParams(query);
    return this.http.get<RecipesResponse>(`${this.baseUrl}/meal-type/${encodeURIComponent(type)}`, {
      params,
    });
  }

  addRecipe(recipe: CreateRecipePayload): Observable<Recipe> {
    return this.http.post<Recipe>(`${this.baseUrl}/add`, recipe);
  }


  updateRecipe(id: number, recipe: UpdateRecipePayload): Observable<Recipe> {
    return this.http.patch<Recipe>(`${this.baseUrl}/${id}`, recipe);
  }

  deleteRecipe(id: number): Observable<DeleteRecipeResponse> {
    return this.http.delete<DeleteRecipeResponse>(`${this.baseUrl}/${id}`);
  }

  private buildParams(query: RecipeQueryParams): HttpParams {
    let params = new HttpParams();

    if (query.limit !== undefined) {
      params = params.set('limit', query.limit);
    }
    if (query.skip !== undefined) {
      params = params.set('skip', query.skip);
    }
    if (query.sortBy) {
      params = params.set('sortBy', query.sortBy);
    }
    if (query.order) {
      params = params.set('order', query.order);
    }

    return params;
  }
}
