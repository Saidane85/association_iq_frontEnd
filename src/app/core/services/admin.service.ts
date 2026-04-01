import { Injectable } from "@angular/core"
import type { Observable } from "rxjs"
import { from, catchError, throwError } from "rxjs"
import api from "./api.service"
import type {
  AdminCandidateRegistrationRequest,
  AdminParentRegistrationRequest,
  AdminFamilyRegistrationRequest,
  TeacherRegistrationRequest,
  AgentRegistrationRequest,
} from "../models/admin.models"
import type { CredentialsResponseDTO } from "../models/registration.models"

@Injectable({
  providedIn: "root",
})
export class AdminService {
  private apiUrl = "/admin"

  constructor() {}

  // Add testConnection method
  testConnection(username: string, password: string): Observable<any> {
    return from(
      api.post(`/auth/login`, { username, password })
        .then(response => response.data)
    ).pipe(
      catchError(error => {
        console.error("Connection test failed:", error);
        return throwError(() => error);
      })
    );
  }

  // Updated endpoints to match backend with correct URL format
  registerCandidate(data: AdminCandidateRegistrationRequest): Observable<CredentialsResponseDTO> {
    console.log("AdminService: Registering candidate with data:", data)

    // Create a copy of the data to avoid modifying the original
    const formattedData = { ...data }

    // Format date if it's a Date object
    if (formattedData.dateNaissance instanceof Date) {
      formattedData.dateNaissance = formattedData.dateNaissance.toISOString().split("T")[0] as unknown as Date
    }

    return from(
      api.post<CredentialsResponseDTO>(`${this.apiUrl}/register/candidate`, formattedData).then((response) => {
        console.log("AdminService: Candidate registration successful:", response.data)
        return response.data
      }),
    ).pipe(
      catchError((error) => {
        console.error("AdminService: Candidate registration error:", error)
        return throwError(() => error)
      }),
    )
  }

  registerNonTechParent(data: AdminParentRegistrationRequest): Observable<CredentialsResponseDTO> {
    console.log("AdminService: Registering parent with data:", data)

    // Create a copy of the data to avoid modifying the original
    const formattedData = { ...data }

    // Format date if it's a Date object
    if (formattedData.dateNaissance instanceof Date) {
      formattedData.dateNaissance = formattedData.dateNaissance.toISOString().split("T")[0] as unknown as Date
    }

    return from(
      api
        .post<CredentialsResponseDTO>(`${this.apiUrl}/register/parent`, formattedData, {
          headers: {
            "Content-Type": "application/json",
          },
        })
        .then((response) => {
          console.log("AdminService: Parent registration successful:", response.data)
          return response.data
        }),
    ).pipe(
      catchError((error) => {
        console.error("AdminService: Parent registration error:", error)
        return throwError(() => error)
      }),
    )
  }




registerFamily(data: any): Observable<CredentialsResponseDTO> {
  // Validate required fields
  if (!data?.parentInfo || !data?.children || data.children.length === 0) {
    return throwError(() => new Error('Parent info and at least one child are required'));
  }

  // Validate child data
  const invalidChildren = data.children.filter((child: any) => 
    !child.nom || !child.prenom || !child.dateNaissance || !child.categoryIds || child.categoryIds.length === 0
  );

  if (invalidChildren.length > 0) {
    return throwError(() => new Error('All children must have name, last name, birth date, and at least one category'));
  }

  return from(
    api.post<CredentialsResponseDTO>(`${this.apiUrl}/register/family`, data)
      .then((response) => {
        if (!response.data) {
          throw new Error('No data received from server');
        }
        return response.data;
      })
      .catch((error) => {
        // Extract server error message if available
        const serverError = error.response?.data?.message || 
                          error.response?.data?.error || 
                          error.message;
        throw new Error(serverError || 'Failed to register family');
      })
  );
}





  registerTeacher(data: TeacherRegistrationRequest): Observable<CredentialsResponseDTO> {
    console.log("AdminService: Registering teacher with data:", data)

    // Create a copy of the data to avoid modifying the original
    const formattedData = { ...data }

    // Format date if it's a Date object
    if (formattedData.dateNaissance instanceof Date) {
      formattedData.dateNaissance = formattedData.dateNaissance.toISOString().split("T")[0] as unknown as Date
    }

    return from(
      api.post<CredentialsResponseDTO>(`${this.apiUrl}/register/teacher`, formattedData).then((response) => {
        console.log("AdminService: Teacher registration successful:", response.data)
        return response.data
      }),
    ).pipe(
      catchError((error) => {
        console.error("AdminService: Teacher registration error:", error)
        
        // Check for specific error messages
        if (error && error.message) {
          if (error.message.includes("Email already in use") || 
              error.response?.data?.message?.includes("Email already in use")) {
            return throwError(() => new Error("Email already in use"));
          }
        }
        
        return throwError(() => error)
      }),
    )
  }

  registerAgent(data: AgentRegistrationRequest): Observable<CredentialsResponseDTO> {
    console.log("AdminService: Registering agent with data:", data)

    // Create a copy of the data to avoid modifying the original
    const formattedData = { ...data }

    // Format date if it's a Date object
    if (formattedData.dateNaissance instanceof Date) {
      formattedData.dateNaissance = formattedData.dateNaissance.toISOString().split("T")[0] as unknown as Date
    }

    return from(
      api.post<CredentialsResponseDTO>(`${this.apiUrl}/register/agent`, formattedData).then((response) => {
        console.log("AdminService: Agent registration successful:", response.data)
        return response.data
      }),
    ).pipe(
      catchError((error) => {
        console.error("AdminService: Agent registration error:", error)
        
        // Check for specific error messages
        if (error && error.message) {
          if (error.message.includes("Email already in use") || 
              error.response?.data?.message?.includes("Email already in use")) {
            return throwError(() => new Error("Email already in use"));
          }
        }
        
        return throwError(() => error)
      }),
    )
  }

  // Get all users by type
  getCandidates(): Observable<any[]> {
    return from(api.get<any[]>(`${this.apiUrl}/candidates`).then((response) => response.data))
  }

  getParents(): Observable<any[]> {
    return from(api.get<any[]>(`${this.apiUrl}/parents`).then((response) => response.data))
  }

  getTeachers(): Observable<any[]> {
    return from(api.get<any[]>(`${this.apiUrl}/teachers`).then((response) => response.data))
  }

  getAgents(): Observable<any[]> {
    return from(api.get<any[]>(`${this.apiUrl}/agents`).then((response) => response.data))
  }

  // Get user details
  getUserDetails(userId: number, userType: string): Observable<any> {
    return from(api.get<any>(`${this.apiUrl}/user/${userType}/${userId}`).then((response) => response.data))
  }

  // Generate credentials card
  generateCredentialsCard(userId: number, userType: string): Observable<string> {
    return from(
      api
        .get<string>(`${this.apiUrl}/credentials-card/${userType}/${userId}`, { responseType: "text" })
        .then((response) => response.data),
    )
  }

  // Get family credentials card by parent username
  getFamilyCredentialsCard(parentUsername: string): Observable<string> {
    return from(
      api
        .get<string>(`${this.apiUrl}/family-credentials-card/${parentUsername}`, { responseType: "text" })
        .then((response) => response.data),
    )
  }

  // Get credentials card by username
  getCredentialsCardByUsername(username: string): Observable<string> {
    return from(
      api
        .get<string>(`${this.apiUrl}/credentials-card/${username}`, { responseType: "text" })
        .then((response) => response.data),
    )
  }

  // Add methods for managing user account setup emails

  /**
   * Check if a user's password reset token has expired
   * @param username The username to check
   * @returns Observable with token status
   */
  checkTokenStatus(username: string): Observable<any> {
    console.log("AdminService: Checking token status for:", username)
    return from(
      api
        .get(`${this.apiUrl}/check-token-status/${username}`)
        .then((response) => {
          console.log("AdminService: Token status check successful:", response)
          return { success: true, data: response.data }
        })
        .catch((error) => {
          console.error("AdminService: Token status check error:", error)
          return { success: false, error: error }
        }),
    )
  }

  /**
   * Resend account setup email to a user
   * @param username The username to resend the email to
   * @returns Observable with the result
   */
  resendSetupEmail(username: string): Observable<any> {
    console.log("AdminService: Resending setup email for:", username)
    return from(
      api
        .post(`${this.apiUrl}/resend-setup-email/${username}`, {})
        .then((response) => {
          console.log("AdminService: Resend setup email successful:", response)
          return { success: true, data: response.data }
        })
        .catch((error) => {
          console.error("AdminService: Resend setup email error:", error)
          return { success: false, error: error }
        }),
    )
  }

  // Find parent ID by username
  findParentIdByUsername(username: string): Observable<any> {
    return from(
      api.get(`${this.apiUrl}/parent/find-by-username/${username}`)
        .then((response) => response.data)
    ).pipe(
      catchError((error) => {
        console.error("Error finding parent by username:", error);
        return throwError(() => error);
      })
    );
  }

  // Add child to existing parent
  addChildToParent(parentId: number, childData: any): Observable<CredentialsResponseDTO> {
    console.log("AdminService: Adding child to parent:", parentId, childData);

    // Format date if it's a Date object
    const formattedData = { ...childData };
    if (formattedData.dateNaissance instanceof Date) {
      formattedData.dateNaissance = formattedData.dateNaissance.toISOString().split('T')[0] as unknown as Date;
    }

    return from(
      api.post<CredentialsResponseDTO>(`${this.apiUrl}/parent/${parentId}/child`, formattedData)
        .then(response => {
          console.log("AdminService: Child added successfully:", response.data);
          return response.data;
        })
    ).pipe(
      catchError(error => {
        console.error("AdminService: Adding child failed:", error);
        return throwError(() => error);
      })
    );
  }
}