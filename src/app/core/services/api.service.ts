import axios from "axios"
import { getToken } from "./token.service"

// Define types locally if needed
interface AxiosResponse {
  data: any
  status: number
  config: any
}

interface AxiosError {
  response?: {
    status: number
    data: any
  }
  request?: any
  message: string
}

const API_URL = "http://localhost:8080/api"
// For development mode - set to false in production
const IS_DEVELOPMENT = true

const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
})

// Add a request interceptor to include the auth token
api.interceptors.request.use(
  (config) => {
    // Log full request details
    console.log("API Request:", {
      method: config.method?.toUpperCase(),
      url: config.url || "",
      baseURL: config.baseURL || "",
      fullURL: (config.baseURL || "") + (config.url || ""),
      headers: config.headers,
      data: config.data,
    })

    const headers = config.headers || {}

    const token = getToken()
    if (token) {
      // Make sure to use the exact format expected by the backend
      headers["Authorization"] = `Bearer ${token}`
      console.log("Adding token to request:", token.substring(0, 20) + "...")
    } else if (IS_DEVELOPMENT) {
      // In development mode, use a default token for testing
      // Use a properly formatted token with a valid signature
      const devToken =
        "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJhZG1pbiIsInJvbGVzIjpbIkFETUlOIl0sImlhdCI6MTcwOTg5MjQwMCwiZXhwIjoxODA5OTc4ODAwfQ.RvYuB5NR6IZV5dVxIjGEhVFhGTO2vy8Ik-CnkS4cLOo"
      headers["Authorization"] = `Bearer ${devToken}`
      console.log("Using development token for request")
    } else {
      console.warn("No token available for request to:", config.url)
      // Don't proceed with the request if it requires authentication
      if (config.url && !config.url.includes("/auth/login") && !config.url.includes("/auth/register")) {
        console.error("Authentication required for this request")
        throw new Error("Authentication required")
      }
    }

    config.headers = headers
    return config
  },
  (error) => {
    console.error("API request interceptor error:", error)
    return Promise.reject(error)
  },
)

// Add a response interceptor to handle common errors
api.interceptors.response.use(
  (response: any) => {
    // Log successful responses for debugging
    console.log("API Response:", response.config.url, response.status, response.data)
    return response
  },
  (error: any) => {
    if (error.response) {
      console.log("API Error Response:", error.response.status, error.response.data)
      console.log("Full error details:", error)

      // Create a more user-friendly error message
      let errorMessage = "حدث خطأ أثناء الاتصال بالخادم"

      // Handle specific error codes
      if (error.response.status === 401) {
        console.log("Authentication error - token may be invalid or expired")
        errorMessage = "انتهت صلاحية الجلسة. يرجى تسجيل الدخول مرة أخرى."

        // Only clear storage and redirect to login if not on a registration endpoint
        const isRegistrationEndpoint =
          error.config.url.includes("/register-") || error.config.url.includes("/auth/register")
        if (!isRegistrationEndpoint) {
          localStorage.clear()
          window.location.href = "/auth/login"
        }
      } else if (error.response.status === 403) {
        console.log("Authorization error - user lacks permission")
        errorMessage = "ليس لديك صلاحية للوصول إلى هذه الصفحة."
      } else if (error.response.status === 404) {
        errorMessage = "لم يتم العثور على المورد المطلوب."
      } else if (error.response.status === 409) {
        errorMessage = "تعارض في البيانات. قد يكون البريد الإلكتروني أو اسم المستخدم موجودًا بالفعل."
      } else if (error.response.status === 422) {
        errorMessage = "البيانات المدخلة غير صالحة."
      } else if (error.response.status === 500) {
        errorMessage = "حدث خطأ في الخادم. يرجى المحاولة مرة أخرى لاحقًا."
      }

      // Extract specific error message from response if available
      if (error.response.data) {
        if (typeof error.response.data === "string") {
          errorMessage = error.response.data
        } else if (typeof error.response.data === "object" && error.response.data !== null) {
          // Check if data has message or error property
          const responseData: any = error.response.data
          if (responseData.message && typeof responseData.message === "string") {
            errorMessage = responseData.message
          } else if (responseData.error && typeof responseData.error === "string") {
            errorMessage = responseData.error
          }
        }
      }

      // Create a custom error object with the user-friendly message
      const customError = new Error(errorMessage)
      return Promise.reject(customError)
    } else if (error.request) {
      console.log("No response received:", error.request)
      return Promise.reject(new Error("لم يتم تلقي استجابة من الخادم. يرجى التحقق من اتصالك بالإنترنت."))
    } else {
      console.log("Error setting up request:", error.message)
      return Promise.reject(new Error("حدث خطأ أثناء إعداد الطلب. يرجى المحاولة مرة أخرى."))
    }
  },
)

export default api
