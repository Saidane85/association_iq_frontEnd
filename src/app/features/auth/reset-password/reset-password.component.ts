import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AuthService } from 'src/app/core/services/auth.service';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environments/environment';

@Component({
  selector: 'app-reset-password',
  templateUrl: './reset-password.component.html',
  styleUrls: ['./reset-password.component.scss']
})
export class ResetPasswordComponent implements OnInit {
  resetForm: FormGroup;
  token: string = '';
  isLoading = false;
  error: string | null = null;
  tokenChecked = false;
  tokenValid = false;
  tokenExpired = false;

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService,
    private snackBar: MatSnackBar,
    private http: HttpClient
  ) {
    this.resetForm = this.fb.group({
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', [Validators.required]]
    }, { validator: this.passwordMatchValidator });
  }

  ngOnInit() {
    // Get token from URL query parameters
    this.route.queryParams.subscribe(params => {
      this.token = params['token'];
      if (!this.token) {
        this.error = 'رمز إعادة تعيين كلمة المرور غير صالح';
        this.snackBar.open(this.error || 'رمز إعادة تعيين كلمة المرور غير صالح', 'إغلاق', {
          duration: 5000,
          horizontalPosition: 'center',
          verticalPosition: 'bottom'
        });
      } else {
        // Validate the token
        this.validateToken();
      }
    });
  }

  validateToken() {
    this.isLoading = true;
    this.http.get(`${environment.apiUrl}/auth/reset-password/validate?token=${this.token}`).subscribe({
      next: (response: any) => {
        this.isLoading = false;
        this.tokenChecked = true;
        this.tokenValid = true;
      },
      error: (err) => {
        this.isLoading = false;
        this.tokenChecked = true;
        this.tokenValid = false;
        
        if (err.error && err.error.error && err.error.error.includes('expired')) {
          this.tokenExpired = true;
          this.error = 'انتهت صلاحية رابط إعادة تعيين كلمة المرور. الرجاء طلب رابط جديد.';
        } else {
          this.error = 'رمز إعادة تعيين كلمة المرور غير صالح';
        }
        
        this.snackBar.open(this.error || 'رمز إعادة تعيين كلمة المرور غير صالح', 'إغلاق', {
          duration: 5000,
          horizontalPosition: 'center',
          verticalPosition: 'bottom'
        });
      }
    });
  }

  passwordMatchValidator(g: FormGroup) {
    return g.get('password')?.value === g.get('confirmPassword')?.value
      ? null : { mismatch: true };
  }

  onSubmit() {
    if (this.resetForm.invalid || !this.tokenValid) {
      return;
    }

    this.isLoading = true;
    this.error = null;

    const { password } = this.resetForm.value;

    console.log('Submitting reset password form with token:', this.token);
    
    this.authService.resetPassword(this.token, password).subscribe({
      next: () => {
        this.isLoading = false;
        this.snackBar.open('تم إعادة تعيين كلمة المرور بنجاح', 'إغلاق', {
          duration: 5000,
          horizontalPosition: 'center',
          verticalPosition: 'bottom'
        });
        this.router.navigate(['/auth/login']);
      },
      error: (err) => {
        console.error('Reset password error:', err);
        this.isLoading = false;
        this.error = err.error?.error || err.error?.message || err.message || 'حدث خطأ أثناء إعادة تعيين كلمة المرور';
        this.snackBar.open(this.error || 'حدث خطأ أثناء إعادة تعيين كلمة المرور', 'إغلاق', {
          duration: 5000,
          horizontalPosition: 'center',
          verticalPosition: 'bottom'
        });
      }
    });
  }

  requestNewLink() {
    this.router.navigate(['/auth/forgot-password']);
  }
} 