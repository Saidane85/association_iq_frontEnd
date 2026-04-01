import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse, AxiosError } from 'axios';
import { getToken, getRefreshToken, saveToken, clearStorage } from '../services/token.service';

const API_URL = 'http://localhost:8080/api';

// Create axios instance
const http: AxiosInstance = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000, // 10 seconds
});

// Request interceptor for adding auth token
http.interceptors.request.use(
  (config: AxiosRequestConfig): AxiosRequestConfig => {
    const token = getToken();
    
    if (token && config.headers) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    
    return config;
  },
  (error: AxiosError): Promise<AxiosError> => {
    return Promise.reject(error);
  }
);

// Response interceptor for handling token refresh
let isRefreshing = false;
let failedQueue: any[] = [];

const processQueue = (error: AxiosError | null, token: string | null = null): void => {
  failedQueue.forEach(prom => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  
  failedQueue = [];
};

http.interceptors.response.use(
  (response: AxiosResponse): AxiosResponse => {
    return response;
  },
  async (error: AxiosError): Promise<any> => {
    const originalRequest = error.config;
    
    // If the error is not related to authentication, reject immediately
    if (!error.response || error.response.status !== 401) {
      return Promise.reject(error);
    }
    
    // Prevent infinite loops
    if (originalRequest && (originalRequest as any)._retry) {
      return Promise.reject(error);
    }
    
    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      })
        .then(token => {
          if (originalRequest && originalRequest.headers) {
            originalRequest.headers['Authorization'] = `Bearer ${token}`;
          }
          return http(originalRequest);
        })
        .catch(err => {
          return Promise.reject(err);
        });
    }
    
    (originalRequest as any)._retry = true;
    isRefreshing = true;
    
    const refreshToken = getRefreshToken();
    
    if (!refreshToken) {
      processQueue(new Error('No refresh token available'));
      clearStorage();
      window.location.href = '/login';
      return Promise.reject(error);
    }
    
    try {
      const response = await axios.post(`${API_URL}/auth/refresh`, { refreshToken });
      const newToken = response.data.token;
      
      saveToken(newToken);
      
      // Update authorization header for the original request
      if (originalRequest && originalRequest.headers) {
        originalRequest.headers['Authorization'] = `Bearer ${newToken}`;
      }
      
      processQueue(null, newToken);
      
      return http(originalRequest);
    } catch (refreshError) {
      processQueue(refreshError as AxiosError);
      clearStorage();
      window.location.href = '/login';
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }
);

// Global error handler
http.interceptors.response.use(
  (response) => response,
  (error) => {
    // Handle specific error codes
    if (error.response) {
      const { status } = error.response;
      
      switch (status) {
        case 400:
          console.error('Bad Request:', error.response.data);
          break;
        case 403:
          console.error('Forbidden:', error.response.data);
          // Handle password reset required case
          if (error.response.data.resetToken) {
            return Promise.resolve({
              data: {
                passwordResetRequired: true,
                resetToken: error.response.data.resetToken,
                resetUrl: error.response.data.resetUrl
              }
            });
          }
          break;
        case 404:
          console.error('Resource Not Found:', error.response.data);
          break;
        case 500:
          console.error('Server Error:', error.response.data);
          break;
        default:
          console.error(`Error ${status}:`, error.response.data);
      }
    } else if (error.request) {
      // The request was made but no response was received
      console.error('Network Error:', error.message);
    } else {
      // Something happened in setting up the request
      console.error('Error:', error.message);
    }
    
    return Promise.reject(error);
  }
);

// Request logger (useful for debugging)
if (process.env.NODE_ENV === 'development') {
  http.interceptors.request.use(request => {
    console.log('Starting Request', request);
    return request;
  });

  http.interceptors.response.use(response => {
    console.log('Response:', response);
    return response;
  });
}

// Helper methods for common HTTP operations
export const httpClient = {
  get: <T>(url: string, config?: AxiosRequestConfig): Promise<T> => {
    return http.get(url, config).then(response => response.data);
  },
  
  post: <T>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> => {
    return http.post(url, data, config).then(response => response.data);
  },
  
  put: <T>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> => {
    return http.put(url, data, config).then(response => response.data);
  },
  
  delete: <T>(url: string, config?: AxiosRequestConfig): Promise<T> => {
    return http.delete(url, config).then(response => response.data);
  },
  
  // For downloading files or getting raw responses
  getRaw: (url: string, config?: AxiosRequestConfig): Promise<AxiosResponse> => {
    return http.get(url, config);
  },
  
  // For handling form data and file uploads
  postForm: <T>(url: string, formData: FormData, config?: AxiosRequestConfig): Promise<T> => {
    return http.post(url, formData, {
      ...config,
      headers: {
        ...config?.headers,
        'Content-Type': 'multipart/form-data'
      }
    }).then(response => response.data);
  }
};

export default http;