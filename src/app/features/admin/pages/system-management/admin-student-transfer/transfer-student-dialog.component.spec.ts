import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TransferStudentDialogComponent } from './transfer-student-dialog.component';

describe('AdminStudentTransferComponent', () => {
  let component: TransferStudentDialogComponent;
  let fixture: ComponentFixture<TransferStudentDialogComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [TransferStudentDialogComponent]
    });
    fixture = TestBed.createComponent(TransferStudentDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
