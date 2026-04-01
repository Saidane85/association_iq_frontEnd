import { Component, EventEmitter, Input, Output } from '@angular/core';

import { Router } from '@angular/router';

@Component({
  selector: 'app-navbar',
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.css']
})
export class NavbarComponent {
  @Input() sidebarOpen = true;
  @Output() toggleSidebar = new EventEmitter<void>();

  constructor(
 
    private router: Router
  ) {}

  navigateToProfile(): void {
    this.router.navigate(['/admin/profile']);
  }

  logout(): void {
  }
}