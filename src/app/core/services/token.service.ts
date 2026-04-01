// Token management service
const TOKEN_KEY = 'token';
const REFRESH_TOKEN_KEY = 'refreshToken';
const USER_KEY = 'currentUser';

export const saveToken = (token: string): void => {
  if (!token) {
    console.warn('Attempting to save null or empty token');
    return;
  }
  console.log('Saving token:', token.substring(0, 20) + '...');
  localStorage.setItem(TOKEN_KEY, token);
};

export const getToken = (): string | null => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) {
    console.log('No token found in localStorage');
    return null;
  }
  console.log('Retrieved token:', token.substring(0, 20) + '...');
  return token;
};

export const saveRefreshToken = (token: string): void => {
  if (!token) {
    console.warn('Attempting to save null or empty refresh token');
    return;
  }
  console.log('Saving refresh token:', token.substring(0, 20) + '...');
  localStorage.setItem(REFRESH_TOKEN_KEY, token);
};

export const getRefreshToken = (): string | null => {
  const token = localStorage.getItem(REFRESH_TOKEN_KEY);
  if (!token) {
    console.log('No refresh token found in localStorage');
    return null;
  }
  console.log('Retrieved refresh token:', token.substring(0, 20) + '...');
  return token;
};

export const saveUser = (user: any): void => {
  if (!user) {
    console.warn('Attempting to save null or empty user');
    return;
  }
  console.log('Saving user:', user);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
};

export const getUser = (): any => {
  const user = localStorage.getItem(USER_KEY);
  if (!user || user === "undefined" || user === "null") {
    console.log('No user found in localStorage');
    return null;
  }
  try {
    const parsedUser = JSON.parse(user);
    console.log('Retrieved user:', parsedUser);
    return parsedUser;
  } catch (error) {
    console.error('Error parsing user from localStorage:', error);
    return null;
  }
};

export const clearStorage = (): void => {
  console.log('Clearing all storage items');
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
};