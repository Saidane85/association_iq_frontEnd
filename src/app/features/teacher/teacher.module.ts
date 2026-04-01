import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { TeacherRoutingModule } from './teacher-routing.module';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { FormsModule } from '@angular/forms';
import { DayTranslatePipe } from "../../shared/pipes/day-translate.pipe";


@NgModule({
  declarations: [
    DashboardComponent
  ],
  imports: [
    CommonModule,
    TeacherRoutingModule,
    FormsModule,
    DayTranslatePipe
]
})
export class TeacherModule { }
