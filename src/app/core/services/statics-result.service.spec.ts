import { TestBed } from '@angular/core/testing';

import { StaticsResultService } from './statics-result.service';

describe('StaticsResultService', () => {
  let service: StaticsResultService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(StaticsResultService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
