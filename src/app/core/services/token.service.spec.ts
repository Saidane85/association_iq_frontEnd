import { TestBed } from '@angular/core/testing';
import { saveToken, getToken, saveRefreshToken, getRefreshToken, saveUser, getUser, clearStorage } from './token.service';

describe('TokenService', () => {
  beforeEach(() => {
    // Clear localStorage before each test
    localStorage.clear();
  });

  afterEach(() => {
    // Clean up after each test
    localStorage.clear();
  });

  it('should save and get token', () => {
    const testToken = 'test-token';
    saveToken(testToken);
    expect(getToken()).toBe(testToken);
  });

  it('should save and get refresh token', () => {
    const testRefreshToken = 'test-refresh-token';
    saveRefreshToken(testRefreshToken);
    expect(getRefreshToken()).toBe(testRefreshToken);
  });

  it('should save and get user', () => {
    const testUser = { id: 1, name: 'Test User' };
    saveUser(testUser);
    expect(getUser()).toEqual(testUser);
  });

  it('should clear all storage', () => {
    // Set some data
    saveToken('test-token');
    saveRefreshToken('test-refresh-token');
    saveUser({ id: 1, name: 'Test User' });

    // Clear storage
    clearStorage();

    // Verify everything is cleared
    expect(getToken()).toBeNull();
    expect(getRefreshToken()).toBeNull();
    expect(getUser()).toBeNull();
  });

  it('should return null for non-existent token', () => {
    expect(getToken()).toBeNull();
  });

  it('should return null for non-existent refresh token', () => {
    expect(getRefreshToken()).toBeNull();
  });

  it('should return null for non-existent user', () => {
    expect(getUser()).toBeNull();
  });
});
