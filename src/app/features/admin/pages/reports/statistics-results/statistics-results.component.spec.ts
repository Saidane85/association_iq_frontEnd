import { ComponentFixture, TestBed } from '@angular/core/testing';

import { StatisticsResultsComponent } from './statistics-results.component';

describe('StatisticsResultsComponent', () => {
  let component: StatisticsResultsComponent;
  let fixture: ComponentFixture<StatisticsResultsComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [StatisticsResultsComponent]
    });
    fixture = TestBed.createComponent(StatisticsResultsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
