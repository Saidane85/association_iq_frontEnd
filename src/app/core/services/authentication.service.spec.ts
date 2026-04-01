import { TestBed } from '@angular/core/testing';
import { authService } from './authentication.service';

describe('AuthenticationService', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({});
  });

  it('should be defined', () => {
    expect(authService).toBeDefined();
  });

  it('should have login method', () => {
    expect(authService.login).toBeDefined();
  });

  it('should have logout method', () => {
    expect(authService.logout).toBeDefined();
  });

  it('should have refreshToken method', () => {
    expect(authService.refreshToken).toBeDefined();
  });

  it('should have resetPassword method', () => {
    expect(authService.resetPassword).toBeDefined();
  });

  it('should have forgotPassword method', () => {
    expect(authService.forgotPassword).toBeDefined();
  });

  it('should have firstLogin method', () => {
    expect(authService.firstLogin).toBeDefined();
  });

  it('should have confirmEmail method', () => {
    expect(authService.confirmEmail).toBeDefined();
  });
});
