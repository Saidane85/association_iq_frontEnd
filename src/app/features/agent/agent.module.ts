import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { AgentRoutingModule } from './agent-routing.module';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { AgentService } from 'src/app/core/services/agent.service';
import { MatTabsModule } from '@angular/material/tabs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatTableModule } from '@angular/material/table';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatIconModule } from '@angular/material/icon';
import { MatRadioModule } from '@angular/material/radio';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCardModule } from '@angular/material/card';
import { DayTranslatePipe } from "../../shared/pipes/day-translate.pipe";

@NgModule({
  declarations: [
    DashboardComponent
  ],
  imports: [
    CommonModule,
    AgentRoutingModule,
    FormsModule,
    ReactiveFormsModule,
    MatTabsModule, MatFormFieldModule,
    MatInputModule, MatSelectModule,
    MatButtonModule, MatTableModule,
    MatProgressSpinnerModule,
    MatIconModule,
    MatRadioModule, MatButtonToggleModule,
    MatCardModule,
    DayTranslatePipe
]
,
providers: [AgentService]
})

export class AgentModule { }
