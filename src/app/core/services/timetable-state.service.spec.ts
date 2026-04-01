import { TestBed } from '@angular/core/testing';

import { TimetableStateService } from './timetable-state.service';

describe('TimetableStateService', () => {
  let service: TimetableStateService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(TimetableStateService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
