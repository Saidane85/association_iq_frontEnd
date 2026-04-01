import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ClassStudentManagementComponent } from './class-student-management.component';

describe('ClassStudentManagementComponent', () => {
  let component: ClassStudentManagementComponent;
  let fixture: ComponentFixture<ClassStudentManagementComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [ClassStudentManagementComponent]
    });
    fixture = TestBed.createComponent(ClassStudentManagementComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
