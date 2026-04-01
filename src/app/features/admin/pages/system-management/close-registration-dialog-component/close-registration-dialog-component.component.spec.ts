import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CloseRegistrationDialogComponentComponent } from './close-registration-dialog-component.component';

describe('CloseRegistrationDialogComponentComponent', () => {
  let component: CloseRegistrationDialogComponentComponent;
  let fixture: ComponentFixture<CloseRegistrationDialogComponentComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [CloseRegistrationDialogComponentComponent]
    });
    fixture = TestBed.createComponent(CloseRegistrationDialogComponentComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
