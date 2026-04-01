import { LoginRequest, LoginResponse } from "../models/auth.models";
import api from "./api.service";
import { saveToken, saveRefreshToken, saveUser, getRefreshToken, clearStorage } from "./token.service";

interface TokenResponse {
  token: string;
  refreshToken: string;
  expiresIn: number;
  user: any;
}

export const authService = {
  // Login with username and password
  login: async (credentials: LoginRequest): Promise<LoginResponse> => {
    try {
      const response = await api.post<TokenResponse>('/auth/login', credentials);
      
      if (response.data.token) {
        console.log('Login successful, saving tokens...');
        // Make sure we're using the exact token format from the response
        const token = response.data.token;
        const refreshToken = response.data.refreshToken;
        
        // Save tokens
        saveToken(token);
        if (refreshToken) {
          saveRefreshToken(refreshToken);
        }
        
        // Save user data
        if (response.data.user) {
          saveUser(response.data.user);
        }
        
        console.log('Tokens and user data saved successfully');
      } else {
        console.warn('Login response did not contain a token');
      }
      
      return response.data as LoginResponse;
    } catch (error: any) {
      console.error('Login error:', error.response?.data || error.message);
      // Handle password reset required case
      if (error.response?.status === 403 && error.response.data?.resetToken) {
        return {
          token: '',
          refreshToken: '',
          expiresIn: 0,
          user: {
            id: 0,
            username: '',
            email: '',
            role: '',
            verified: false,
            passwordResetRequired: true,
            resetToken: error.response.data.resetToken,
            resetUrl: error.response.data.resetUrl
          }
        };
      }
      throw new Error(error.response?.data?.message || 'Login failed');
    }
  },
  
  // Logout user
  logout: async (): Promise<void> => {
    try {
      const refreshToken = getRefreshToken();
      // Clear storage first to ensure user is logged out even if API call fails
      clearStorage();
      
      if (refreshToken) {
        await api.post('/auth/logout', { refreshToken });
      }
    } catch (error: any) {
      console.error('Logout error:', error.message || 'Unknown error during logout');
      // We've already cleared storage, so just log the error
    }
    return Promise.resolve();
  },
  
  // Refresh token
  refreshToken: async (refreshToken: string): Promise<string> => {
    try {
      const response = await api.post<{ token: string }>('/auth/refresh', { refreshToken });
      const newToken = response.data.token;
      if (newToken) {
        saveToken(newToken);
        console.log('Token refreshed successfully');
      } else {
        console.warn('Token refresh response did not contain a new token');
      }
      return newToken;
    } catch (error: any) {
      console.error('Token refresh error:', error.response?.data || error.message);
      throw new Error(error.response?.data?.message || 'Token refresh failed');
    }
  },
  
  // Reset password with token
  resetPassword: async (token: string, newPassword: string): Promise<void> => {
    try {
      await api.post(`/auth/reset-password`, { newPassword, token });
    } catch (error: any) {
      console.error('Password reset error:', error.response?.data || error.message);
      throw new Error(error.response?.data?.message || 'Password reset failed');
    }
  },
  
  // Request password reset
  forgotPassword: async (email: string): Promise<void> => {
    try {
      await api.post('/auth/forgot-password', { email });
    } catch (error: any) {
      console.error('Forgot password error:', error.response?.data || error.message);
      throw new Error(error.response?.data?.message || 'Password reset request failed');
    }
  },
  
  // First login with one-time code
  firstLogin: async (username: string, code: string, newPassword: string): Promise<LoginResponse> => {
    try {
      const response = await api.post<TokenResponse>('/auth/first-login', 
        { newPassword },
        { params: { username, code } }
      );
      
      if (response.data.token) {
        console.log('First login successful, saving tokens...');
        const token = response.data.token;
        const refreshToken = response.data.refreshToken;
        
        // Save tokens
        saveToken(token);
        if (refreshToken) {
          saveRefreshToken(refreshToken);
        }
        
        // Save user data
        if (response.data.user) {
          saveUser(response.data.user);
        }
        
        console.log('Tokens and user data saved successfully');
      } else {
        console.warn('First login response did not contain a token');
      }
      
      return response.data as LoginResponse;
    } catch (error: any) {
      console.error('First login error:', error.response?.data || error.message);
      throw new Error(error.response?.data?.message || 'First login failed');
    }
  },
  
  // Confirm email
  confirmEmail: async (token: string): Promise<void> => {
    try {
      await api.get(`/auth/confirm`, { params: { token } });
    } catch (error: any) {
      console.error('Email confirmation error:', error.response?.data || error.message);
      throw new Error(error.response?.data?.message || 'Email confirmation failed');
    }
  }
};