import { ComponentFixture, TestBed } from '@angular/core/testing';

import { UnscheduledOptionsDialogComponent } from './unscheduled-options.component';

describe('UnscheduledOptionsComponent', () => {
  let component: UnscheduledOptionsDialogComponent;
  let fixture: ComponentFixture<UnscheduledOptionsDialogComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [UnscheduledOptionsDialogComponent]
    });
    fixture = TestBed.createComponent(UnscheduledOptionsDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
