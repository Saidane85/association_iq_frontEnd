import { Component, OnInit, OnDestroy, Input } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { Router, NavigationEnd, ActivatedRoute, Event } from '@angular/router';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';
import { AuthService } from './core/services/auth.service'; // Add this import

interface Breadcrumb {
  label: string;
  link?: string;
}

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent implements OnInit {
  title(title: any) {
    throw new Error('Method not implemented.');
  }
  @Input() pageTitle = '';
  welcomeMessage = 'مرحباً بك!';
  breadcrumbs: Breadcrumb[] = [];
  currentUser: any = { name: 'المستخدم' };

  constructor(
    private router: Router,
    private activatedRoute: ActivatedRoute,
    private titleService: Title,
    private authService: AuthService // Add this to constructor
  ) {}

  ngOnInit(): void {
    // Update welcome message with user name
    this.updateWelcomeMessage();

    // Listen to route changes to update breadcrumbs AND check for redirects
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        // Check if we're at the root or home page and redirect if needed
        if (event.url === '/' || event.url === '/home') {
          this.checkUserAndRedirect();
        }
        
        this.updateBreadcrumbs();
        this.updatePageTitle();
      });

    // Initial breadcrumbs and page title
    this.updateBreadcrumbs();
    this.updatePageTitle();
    
    // Also check on initial load if we're at root or home
    if (this.router.url === '/' || this.router.url === '/home') {
      this.checkUserAndRedirect();
    }
  }

  // Add this new method for user role redirection
  private checkUserAndRedirect(): void {
    const user = this.authService.currentUserValue;
    
    // If user is logged in, redirect to appropriate dashboard
    if (user && user.role) {
      console.log('User is authenticated with role:', user.role);
      
      switch (user.role) {
        case 'ADMIN':
          this.router.navigate(['/dashboard/admin']);
          break;
        case 'AGENT':
          this.router.navigate(['/dashboard/agent']);
          break;
        case 'ENSEIGANT':
          this.router.navigate(['/dashboard/teacher']);
          break;
        case 'PARENT':
          this.router.navigate(['/dashboard/parent']);
          break;
        case 'CANDIDATE':
          this.router.navigate(['/dashboard/candidate']);
          break;
        default:
          // If role doesn't match any dashboard, stay on home page
          console.log('Unknown role, staying on home page');
      }
    } else {
      console.log('User not authenticated, staying on home page');
    }
  }

  updateWelcomeMessage(): void {
    // Get user data from a service in a real app
    // Update this to use the actual authenticated user
    const authenticatedUser = this.authService.currentUserValue;
    if (authenticatedUser && authenticatedUser.username) {
      this.welcomeMessage = `مرحباً بك ${authenticatedUser.username}!`;
      this.currentUser = { name: authenticatedUser.username };
    } else {
      this.welcomeMessage = `مرحباً بك ${this.currentUser.name}!`;
    }
  }

  updateBreadcrumbs(): void {
    const root = this.activatedRoute.root;
    this.breadcrumbs = this.getBreadcrumbs(root);

    // Always ensure we have at least a home breadcrumb
    if (this.breadcrumbs.length === 0) {
      this.breadcrumbs = [{ label: 'الرئيسية', link: '/dashboard' }];
    }
  }

  private getBreadcrumbs(
    route: ActivatedRoute,
    url = '',
    breadcrumbs: Breadcrumb[] = []
  ): Breadcrumb[] {
    const children: ActivatedRoute[] = route.children;

    if (children.length === 0) {
      return breadcrumbs;
    }

    for (const child of children) {
      const routeURL: string = child.snapshot.url
        .map((segment) => segment.path)
        .join('/');
      if (routeURL !== '') {
        url += `/${routeURL}`;
      }

      const label = child.snapshot.data['breadcrumb'];
      if (label) {
        breadcrumbs.push({
          label: label,
          link: url,
        });
      }

      return this.getBreadcrumbs(child, url, breadcrumbs);
    }

    return breadcrumbs;
  }

  updatePageTitle(): void {
    let title = 'لوحة التحكم';
    if (this.pageTitle) {
      title = this.pageTitle;
    } else if (this.breadcrumbs.length > 0) {
      title = this.breadcrumbs[this.breadcrumbs.length - 1].label;
    }
    this.titleService.setTitle(title);
  }
  
  toggleTheme() {
    document.body.classList.toggle('dark-theme');
  }
}