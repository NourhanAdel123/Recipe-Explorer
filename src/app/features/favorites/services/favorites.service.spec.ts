import { TestBed } from '@angular/core/testing';
import { FavoritesService } from './favorites.service';

const STORAGE_KEY = 'recipe-explorer:favorites';

describe('FavoritesService', () => {
  let service: FavoritesService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(FavoritesService);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should add, toggle, remove, and persist favorites in localStorage', () => {
    const pasta = { id: 1, name: 'Pasta' };

    expect(service.count()).toBe(0);
    expect(service.isFavorite(1)).toBe(false);

    const added = service.toggle(pasta);
    expect(added).toBe(true);
    expect(service.isFavorite(1)).toBe(true);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')).toEqual([pasta]);

    const removed = service.toggle(pasta);
    expect(removed).toBe(false);
    expect(service.count()).toBe(0);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')).toEqual([]);
  });

  it('should load persisted favorites on initialization', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([{ id: 7, name: 'Ramen' }]));
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    const freshService = TestBed.inject(FavoritesService);

    expect(freshService.count()).toBe(1);
    expect(freshService.favorites()[0].name).toBe('Ramen');
  });

  it('should gracefully handle invalid JSON in localStorage', () => {
    localStorage.setItem(STORAGE_KEY, '{not-json');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    const freshService = TestBed.inject(FavoritesService);

    expect(freshService.favorites()).toEqual([]);
  });
});
