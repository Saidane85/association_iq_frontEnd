// pages/home/home.component.ts
import { Component, OnInit } from "@angular/core";
import { Router } from "@angular/router";
import { AuthService } from "../../core/services/auth.service";

@Component({
  selector: "app-home",
  templateUrl: "./home.component.html",
  styleUrls: ["./home.component.scss"],
})
export class HomeComponent implements OnInit {
  isAuthenticated = false;
  currentUser: any = null;

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    console.log('HomeComponent: Initializing');
    this.checkAuthStatus();
  }

  private checkAuthStatus(): void {
    this.isAuthenticated = this.authService.isLoggedIn;
    console.log('HomeComponent: isAuthenticated:', this.isAuthenticated);
    console.log('HomeComponent: LocalStorage token:', localStorage.getItem('token'));
    console.log('HomeComponent: LocalStorage currentUser:', localStorage.getItem('currentUser'));
    if (this.isAuthenticated) {
      this.loadUserData();
    }
  }

  private loadUserData(): void {
    this.authService.currentUser$.subscribe({
      next: (user: any) => {
        this.currentUser = user;
        console.log('HomeComponent: Current user loaded:', user);
      },
      error: () => {
        this.isAuthenticated = false;
        console.log('HomeComponent: Error loading user');
      },
    });
  }

  login(): void {
    console.log('HomeComponent: Navigating to login');
    this.router.navigate(["/auth/login"]);
  }

  register(): void {
    console.log('HomeComponent: Navigating to register');
    this.router.navigate(["/auth/register"]);
  }

  scrollToSection(event: Event, sectionId: string): void {
    event.preventDefault();
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  }
}