import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TimetableGenerationComponent } from './timetable-generation.component';

describe('TimetableGenerationComponent', () => {
  let component: TimetableGenerationComponent;
  let fixture: ComponentFixture<TimetableGenerationComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [TimetableGenerationComponent]
    });
    fixture = TestBed.createComponent(TimetableGenerationComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
