import { NgModule } from "@angular/core"
import { CommonModule } from "@angular/common"
import { FormsModule, ReactiveFormsModule } from "@angular/forms"
import { RouterModule } from "@angular/router"

// Material Imports
import { MatButtonModule } from "@angular/material/button"
import { MatCardModule } from "@angular/material/card"
import { MatChipsModule } from "@angular/material/chips"
import { MatDialogModule } from "@angular/material/dialog"
import { MatFormFieldModule } from "@angular/material/form-field"
import { MatIconModule } from "@angular/material/icon"
import { MatInputModule } from "@angular/material/input"
import { MatProgressSpinnerModule } from "@angular/material/progress-spinner"
import { MatSelectModule } from "@angular/material/select"
import { MatSnackBar, MatSnackBarModule } from "@angular/material/snack-bar"
import { MatTabsModule } from "@angular/material/tabs"
import { MatTooltipModule } from "@angular/material/tooltip"
import { MatExpansionModule } from '@angular/material/expansion';
import { MatRadioModule } from '@angular/material/radio';
// Components
import { TimetableParametersComponent } from "./timetable-parameters/timetable-parameters.component"
import { TimetableSelectorComponent } from "./timetable-selector/timetable-selector.component"
import { TimetableGridComponent } from "./timetable-grid/timetable-grid.component"
import { SessionDetailsComponent } from "./session-details/session-details.component"
import { ConflictResolutionDialogComponent } from "./conflict-resolution-dialog/conflict-resolution-dialog.component"
import { TimetableGenerationComponent } from './timetable-generation/timetable-generation.component'
import { UnscheduledOptionsDialogComponent } from './unscheduled-options/unscheduled-options.component'

// Services
import { TimetableStateService } from "../../core/services/timetable-state.service"
import { TimetableService } from "../../core/services/timetable.service"
import { TimetableParameterService } from "../../core/services/timetable-parameter.service"
import { MatListModule } from "@angular/material/list"
import { MatSlideToggleModule } from "@angular/material/slide-toggle" 
import { MatCheckboxModule } from "@angular/material/checkbox"

// Pipes
import { DayTranslatePipe } from "src/app/shared/pipes/day-translate.pipe"
import { AdminRoutingModule } from "../admin/admin-routing.module";

@NgModule({
  declarations: [
  TimetableParametersComponent,
    TimetableSelectorComponent,
    TimetableGridComponent,
    SessionDetailsComponent,
    ConflictResolutionDialogComponent,
    TimetableGenerationComponent,
    UnscheduledOptionsDialogComponent,
  ],
  imports: [
   CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule,
    MatButtonModule,
    MatCardModule,
    MatChipsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    MatSnackBarModule,
    MatTabsModule,
    MatTooltipModule,
    MatExpansionModule,
    MatRadioModule,
    MatListModule,
    MatSlideToggleModule,
    MatCheckboxModule,
    MatDialogModule,
    DayTranslatePipe,
    AdminRoutingModule,// ✅ Move from providers to imports
  ],
  exports: [
    TimetableParametersComponent,
    TimetableSelectorComponent,
    TimetableGridComponent,
    SessionDetailsComponent,
    ConflictResolutionDialogComponent,
  ],
  providers: [
    TimetableStateService, 
    TimetableService, 
    TimetableParameterService,

  ],
})
export class TimetableModule {}