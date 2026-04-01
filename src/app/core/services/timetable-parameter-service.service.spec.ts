import { TestBed } from '@angular/core/testing';

import { TimetableParameterService } from './timetable-parameter.service';

describe('TimetableParameterServiceService', () => {
  let service: TimetableParameterService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(TimetableParameterService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
