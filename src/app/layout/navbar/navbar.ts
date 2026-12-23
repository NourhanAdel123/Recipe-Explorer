import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

export interface NavItem {
  label: string;
  path: string;
  exact?: boolean;
}

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './navbar.html',
  styleUrl: './navbar.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Navbar {
  readonly navItems: readonly NavItem[] = [
    { label: 'Recipes', path: '/', exact: true },
    { label: 'Favorites', path: '/favorites' },
    { label: 'Add Recipe', path: '/recipes/new' },
  ];
}
