import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ExamTypeManageComponent } from './exam-type-manage.component';

describe('ExamTypeManageComponent', () => {
  let component: ExamTypeManageComponent;
  let fixture: ComponentFixture<ExamTypeManageComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [ExamTypeManageComponent]
    });
    fixture = TestBed.createComponent(ExamTypeManageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
