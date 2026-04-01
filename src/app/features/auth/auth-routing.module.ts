import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ResetPasswordComponent } from './reset-password/reset-password.component';
import { LoginComponent } from './login/login.component';
import { RegisterComponent } from './register/register.component';
import { CandidateRegisterComponent } from './register/candidate-register/candidate-register.component';
import { ParentRegisterComponent } from './register/parent-register/parent-register.component';
import { ForgotPasswordComponent } from './forgot-password/forgot-password.component';
import { FirstLoginComponent } from './first-login/first-login.component';

const routes: Routes = [
  {
    path: 'login',
    component: LoginComponent
  },
  {
    path: 'register',
    component: RegisterComponent
  },
  {
    path: 'register/candidate',
    component: CandidateRegisterComponent
  },
  {
    path: 'register/parent',
    component: ParentRegisterComponent
  },
  {
    path: 'reset-password',
    component: ResetPasswordComponent
  },
  {
    path: 'forgot-password',
    component: ForgotPasswordComponent
  },
  {
    path: 'first-login',
    component: FirstLoginComponent
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class AuthRoutingModule { } 