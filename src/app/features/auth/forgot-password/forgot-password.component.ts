import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-forgot-password',
  templateUrl: './forgot-password.component.html',
  styleUrls: ['./forgot-password.component.scss']
})
export class ForgotPasswordComponent implements OnInit {
  forgotPasswordForm: FormGroup;
  isLoading = false;
  submitted = false;
  error: string | null = null;
  emailSent = false;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private authService: AuthService,
    private toastr: ToastrService
  ) {
    this.forgotPasswordForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]]
    });
  }

  ngOnInit(): void {
  }

  onSubmit(): void {
    this.submitted = true;
    if (this.forgotPasswordForm.invalid) {
      return;
    }

    this.isLoading = true;
    this.error = null;

    this.authService.forgotPassword(this.forgotPasswordForm.value.email)
      .subscribe({
        next: () => {
          this.isLoading = false;
          this.emailSent = true;
          this.toastr.success('تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني', 'نجاح');
        },
        error: (err) => {
          this.isLoading = false;
          this.error = err.message || 'حدث خطأ أثناء إرسال رابط إعادة تعيين كلمة المرور';
          this.toastr.error(this.error || '', 'خطأ');
        }
      });
  }
} 