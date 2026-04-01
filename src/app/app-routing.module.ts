import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AuthLayoutComponent } from './layout/auth-layout/auth-layout.component';
import { HomeComponent } from './pages/home/home.component';
import { AuthGuard } from './core/guards/auth.guard';
import { RoleGuard } from './core/guards/role.guard';

const routes: Routes = [
  {
    path: '',
    component: HomeComponent,
    pathMatch: 'full',
  },
  {
    path: 'auth',
    component: AuthLayoutComponent,
    loadChildren: () => import('./features/auth/auth.module').then((m) => m.AuthModule),
  },
  {
    path: 'dashboard',
    canActivate: [AuthGuard], // Optional: Add a guard for the parent route
    children: [
      {
        path: '',
        redirectTo: 'admin', // Redirect to a default child route
        pathMatch: 'full',
      },
      {
        path: 'admin',
        canActivate: [RoleGuard],
        data: { roles: ['ADMIN'] },
        loadChildren: () => import('./features/admin/admin.module').then((m) => m.AdminModule),
      },
      {
  path: 'teacher',
  canActivate: [RoleGuard],
  data: { roles: ['ENSEIGNANT'] },  // ← Corriger la faute de frappe
  loadChildren: () => import('./features/teacher/teacher.module').then((m) => m.TeacherModule),
},
      {
        path: 'agent',
        canActivate: [RoleGuard],
        data: { roles: ['AGENT'] },
        loadChildren: () => import('./features/agent/agent.module').then((m) => m.AgentModule),
      },
      {
        path: 'parent',
        canActivate: [RoleGuard],
        data: { roles: ['PARENT'] },
        loadChildren: () => import('./features/parent/parent.module').then((m) => m.ParentModule),
      },
      {
        path: 'candidate',
        canActivate: [RoleGuard],
        data: { roles: ['CANDIDATE'] },
        loadChildren: () => import('./features/candidate/candidate.module').then((m) => m.CandidateModule),
      },
    ],
  },
  {
    path: '**',
    redirectTo: '',
    pathMatch: 'full',
  },
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule],
})
export class AppRoutingModule {}