import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ConflictResolutionDialogComponent } from './conflict-resolution-dialog.component';

describe('ConflictResolutionDialogComponent', () => {
  let component: ConflictResolutionDialogComponent;
  let fixture: ComponentFixture<ConflictResolutionDialogComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [ConflictResolutionDialogComponent]
    });
    fixture = TestBed.createComponent(ConflictResolutionDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
