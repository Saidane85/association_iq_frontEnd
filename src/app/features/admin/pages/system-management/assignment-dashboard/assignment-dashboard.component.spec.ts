import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AssignmentDashboardComponent } from './assignment-dashboard.component.js';

describe('AssignmentDashboardComponenComponent', () => {
  let component: AssignmentDashboardComponent;
  let fixture: ComponentFixture<AssignmentDashboardComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [AssignmentDashboardComponent]
    });
    fixture = TestBed.createComponent(AssignmentDashboardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
