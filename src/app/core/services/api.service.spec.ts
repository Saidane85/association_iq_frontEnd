import { TestBed } from '@angular/core/testing';
import api from './api.service';

describe('ApiService', () => {
  let service: any;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = api;
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
