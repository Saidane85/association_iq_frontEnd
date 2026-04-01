import { TestBed } from '@angular/core/testing';

import { TimetableManagementService } from './timetable-management.service';

describe('TimetableManagementService', () => {
  let service: TimetableManagementService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(TimetableManagementService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
