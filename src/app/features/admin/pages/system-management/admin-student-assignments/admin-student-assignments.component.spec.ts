import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AdminStudentAssignmentsComponent } from './admin-student-assignments.component';

describe('AdminStudentAssignmentsComponent', () => {
  let component: AdminStudentAssignmentsComponent;
  let fixture: ComponentFixture<AdminStudentAssignmentsComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [AdminStudentAssignmentsComponent]
    });
    fixture = TestBed.createComponent(AdminStudentAssignmentsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
