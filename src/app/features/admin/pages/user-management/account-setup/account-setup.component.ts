import { Injectable } from "@angular/core"
import { type Observable, from } from "rxjs"
import api from "src/app/core/services/api.service"

@Injectable({
  providedIn: "root",
})
export class UserService {
  private apiUrl = "/api/users"
  private adminApiUrl = "/api/admin"

  constructor() {}

  /**
   * Get users with optional filtering
   * @param options Filter options (roles, status, etc.)
   * @returns Observable with user data
   */
  getUsers(options: { roles?: string[]; status?: string; page?: number; size?: number } = {}): Observable<any> {
    // Build query parameters
    const params: Record<string, string> = {}

    if (options.roles && options.roles.length > 0) {
      params['roles'] = options.roles.join(",")
    }

    if (options.status) {
      params['status'] = options.status
    }

    if (options.page !== undefined) {
      params['page'] = options.page.toString()
    }

    if (options.size !== undefined) {
      params['size'] = options.size.toString()
    }

    // Convert params object to URL query string
    const queryString = Object.keys(params)
      .map((key) => `${encodeURIComponent(key)}=${encodeURIComponent(params[key])}`)
      .join("&")

    const url = `${this.adminApiUrl}/users${queryString ? `?${queryString}` : ""}`

    return from(
      Promise.resolve(api
        .get(url)
        .then((response) => {
          console.log("Users fetched successfully:", response.data)
          return response.data
        })
        .catch((error) => {
          console.error("Error fetching users:", error)
          throw error
        }))
    )
  }

  /**
   * Get user profile for the current user
   * @returns Observable with user profile data
   */
  getUserProfile(): Observable<any> {
    return from(
      Promise.resolve(api
        .get(`${this.apiUrl}/profile`)
        .then((response) => response.data)
        .catch((error) => {
          console.error("Error fetching user profile:", error)
          throw error
        }))
    )
  }

  /**
   * Update user profile
   * @param userData User data to update
   * @returns Observable with updated user data
   */
  updateUserProfile(userData: any): Observable<any> {
    return from(
      Promise.resolve(api
        .put(`${this.apiUrl}/profile`, userData)
        .then((response) => response.data)
        .catch((error) => {
          console.error("Error updating user profile:", error)
          throw error
        }))
    )
  }

  /**
   * Change user password
   * @param passwordData Object containing old and new password
   * @returns Observable with result
   */
  changePassword(passwordData: { oldPassword: string; newPassword: string }): Observable<any> {
    return from(
      Promise.resolve(api
        .post(`${this.apiUrl}/change-password`, passwordData)
        .then((response) => response.data)
        .catch((error) => {
          console.error("Error changing password:", error)
          throw error
        }))
    )
  }

  /**
   * Get user by ID (admin only)
   * @param userId User ID
   * @returns Observable with user data
   */
  getUserById(userId: number): Observable<any> {
    return from(
      Promise.resolve(api
        .get(`${this.adminApiUrl}/users/${userId}`)
        .then((response) => response.data)
        .catch((error) => {
          console.error(`Error fetching user with ID ${userId}:`, error)
          throw error
        }))
    )
  }

  /**
   * Update user (admin only)
   * @param userId User ID
   * @param userData User data to update
   * @returns Observable with updated user data
   */
  updateUser(userId: number, userData: any): Observable<any> {
    return from(
      Promise.resolve(api
        .put(`${this.adminApiUrl}/users/${userId}`, userData)
        .then((response) => response.data)
        .catch((error) => {
          console.error(`Error updating user with ID ${userId}:`, error)
          throw error
        }))
    )
  }

  /**
   * Delete user (admin only)
   * @param userId User ID
   * @returns Observable with result
   */
  deleteUser(userId: number): Observable<any> {
    return from(
      Promise.resolve(api
        .delete(`${this.adminApiUrl}/users/${userId}`)
        .then((response) => response.data)
        .catch((error) => {
          console.error(`Error deleting user with ID ${userId}:`, error)
          throw error
        }))
    )
  }
}
