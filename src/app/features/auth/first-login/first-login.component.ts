import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-first-login',
  templateUrl: './first-login.component.html',
  styleUrls: ['./first-login.component.scss']
})
export class FirstLoginComponent implements OnInit {
  firstLoginForm: FormGroup;
  username: string = '';
  code: string = '';
  isLoading = false;
  showPassword = false;
  showConfirmPassword = false;
  submitted = false;
  error: string | null = null;

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService,
    private toastr: ToastrService
  ) {
    this.firstLoginForm = this.fb.group({
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', Validators.required]
    }, {
      validators: this.passwordMatchValidator
    });
  }

  ngOnInit(): void {
    // Get username and code from URL query params
    this.route.queryParams.subscribe(params => {
      this.username = params['username'] || '';
      this.code = params['code'] || '';
      
      if (!this.username || !this.code) {
        this.error = 'بيانات غير صالحة للدخول الأول';
        this.toastr.error('بيانات غير صالحة للدخول الأول', 'خطأ');
      }
    });
  }

  passwordMatchValidator(form: FormGroup) {
    const password = form.get('password')?.value;
    const confirmPassword = form.get('confirmPassword')?.value;
    
    if (password !== confirmPassword) {
      form.get('confirmPassword')?.setErrors({ mismatch: true });
      return { mismatch: true };
    }
    
    return null;
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  toggleConfirmPasswordVisibility(): void {
    this.showConfirmPassword = !this.showConfirmPassword;
  }

  onSubmit(): void {
    this.submitted = true;
    if (this.firstLoginForm.invalid || !this.username || !this.code) {
      return;
    }

    this.isLoading = true;
    this.error = null;

    this.authService.firstLogin(
      this.username,
      this.code,
      this.firstLoginForm.value.password
    ).subscribe({
      next: (response) => {
        this.isLoading = false;
        this.toastr.success('تم تعيين كلمة المرور بنجاح', 'نجاح');
        
        // If response contains user information, redirect based on role
        if (response.user && response.user.role) {
          const role = response.user.role.toLowerCase();
          this.router.navigate([`/dashboard/${role}`]);
        } else {
          // Default fallback
          this.router.navigate(['/dashboard']);
        }
      },
      error: (err) => {
        this.isLoading = false;
        this.error = err.message || 'حدث خطأ أثناء تعيين كلمة المرور';
        this.toastr.error(this.error || '', 'خطأ');
      }
    });
  }
} 