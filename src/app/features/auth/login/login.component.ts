import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent implements OnInit {
  loginForm: FormGroup;
  isLoading = false;
  error: string | null = null;
  showPassword = false;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private authService: AuthService,
    private route: ActivatedRoute
  ) {
    this.loginForm = this.fb.group({
      username: ['', Validators.required],
      password: ['', [Validators.required, Validators.minLength(4)]]
    });
  }

  ngOnInit(): void {
    // Check if we were redirected here with a logout=true parameter
    this.route.queryParams.subscribe(params => {
      if (params['logout'] === 'true') {
        this.authService.logout().subscribe();
      }
    });
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

 // In your LoginComponent class

onSubmit(): void {
  if (this.loginForm.invalid) {
    return;
  }

  this.isLoading = true;
  this.error = null;

  const credentials = {
    username: this.loginForm.get('username')?.value,
    password: this.loginForm.get('password')?.value,
  };

  // First attempt a normal login without any special handling
  this.authService.login(credentials).subscribe({
    next: (response) => {
      this.isLoading = false;
      
      // Get the current user from the auth service
      const user = this.authService.currentUserValue;
      
      // Check if user role is teacher or agent
      const isTeacherOrAgent = user?.role && 
        (user.role.toUpperCase() === 'ENSEIGNANT' || user.role.toUpperCase() === 'AGENT');
      
      // Look for password reset indicators in the response
      const resetToken = response.resetToken || 
                        (response.user && response.user.resetToken);
      const passwordResetRequired = user?.passwordResetRequired || 
                                   (response.user && response.user.passwordResetRequired);
      
      console.log('Login response:', {
        role: user?.role,
        isTeacherOrAgent,
        hasResetToken: !!resetToken,
        passwordResetRequired
      });
      
      // Only redirect to password reset if BOTH conditions are true:
      // 1. User is actually a teacher or agent (based on role, not username)
      // 2. Password reset is required and a reset token exists
      if (isTeacherOrAgent && resetToken && passwordResetRequired) {
        console.log('Redirecting to first-login for password reset');
        this.router.navigate(['/auth/first-login'], {
          queryParams: { 
            username: credentials.username,
            code: resetToken
          }
        });
        return;
      }
      
      // Check user role and redirect accordingly
      if (user && user.role) {
        const role = user.role.toUpperCase();
        console.log('Redirecting based on role:', role);
        
        switch (role) {
          case 'ADMIN':
            this.router.navigate(['/dashboard/admin']);
            break;
          case 'AGENT':
            this.router.navigate(['/dashboard/agent']);
            break;
          case 'ENSEIGNANT':
            this.router.navigate(['/dashboard/teacher']);
            break;
          case 'PARENT':
            this.router.navigate(['/dashboard/parent']);
            break;
          case 'CANDIDATE':
          case 'CONDIDAT':
            this.router.navigate(['/dashboard/candidate']);
            break;
          default:
            console.warn('Unknown role:', role);
            this.router.navigate(['/dashboard']);
        }
      } else {
        // Fallback to dashboard
        console.warn('No user role found, defaulting to dashboard');
        this.router.navigate(['/dashboard']);
      }
    },
    error: (err) => {
      this.isLoading = false;
      console.error('Login error:', err);
      
      // Handle password reset required error
      if (err.message && err.message.includes('Password reset required')) {
        console.log('Password reset required error detected');
        
        // Extract username from the form
        const username = this.loginForm.get('username')?.value;
        
        // Check if this is likely an agent or teacher by username pattern
        const isLikelyAgentOrTeacher = username && (
          username.toLowerCase().includes('agent') || 
          username.toLowerCase().includes('teacher') || 
          username.toLowerCase().includes('ens') || 
          username.toLowerCase().includes('prof') ||
          username.toLowerCase().includes('enseignant')
        );
        
        // Only proceed with reset token request if it's likely an agent/teacher
        if (isLikelyAgentOrTeacher) {
          console.log('Username appears to be agent/teacher, requesting reset token');
          
          // For agent/teacher accounts, we need to attempt to get a reset token from the API
          this.authService.getPasswordResetToken(username).subscribe({
            next: (resetResponse) => {
              if (resetResponse && resetResponse.resetToken) {
                // Navigate to first login with reset token
                this.router.navigate(['/auth/first-login'], {
                  queryParams: {
                    username: username,
                    code: resetResponse.resetToken
                  }
                });
              } else {
                this.error = 'فشل في الحصول على رمز إعادة تعيين كلمة المرور';
              }
            },
            error: (resetErr) => {
              console.error('Failed to get reset token:', resetErr);
              this.error = 'فشل في الحصول على رمز إعادة تعيين كلمة المرور';
            }
          });
        } else {
          // For candidates and other users, show a more specific error message
          console.log('Username does not appear to be agent/teacher, showing login error');
          this.error = 'خطأ في اسم المستخدم أو كلمة المرور. إذا كنت مرشحًا، يرجى التحقق من بياناتك.';
        }
        
        return;
      }
      
      this.error = err.error?.error || err.message || 'فشل تسجيل الدخول';
    }
  });
}
}
