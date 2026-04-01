import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TimetableSelectorComponent } from './timetable-selector.component';

describe('TimetableSelectorComponent', () => {
  let component: TimetableSelectorComponent;
  let fixture: ComponentFixture<TimetableSelectorComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [TimetableSelectorComponent]
    });
    fixture = TestBed.createComponent(TimetableSelectorComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
