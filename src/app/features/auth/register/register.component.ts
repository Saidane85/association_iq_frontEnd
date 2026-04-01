import { Component } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-register',
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.scss']
})
export class RegisterComponent {
  constructor(private router: Router) {}

  navigateToParentRegister(): void {
    this.router.navigate(['/auth/register/parent']);
  }

  navigateToCandidateRegister(): void {
    this.router.navigate(['/auth/register/candidate']);
  }
} 