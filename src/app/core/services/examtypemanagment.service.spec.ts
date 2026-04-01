import { TestBed } from '@angular/core/testing';

import { ExamtypemanagmentService } from './examtypemanagment.service';

describe('ExamtypemanagmentService', () => {
  let service: ExamtypemanagmentService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ExamtypemanagmentService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
