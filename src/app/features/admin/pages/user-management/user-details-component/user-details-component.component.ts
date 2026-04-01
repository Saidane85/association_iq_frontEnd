import { Component, OnInit } from "@angular/core"
import { ActivatedRoute, Router } from "@angular/router"
import { MatSnackBar } from "@angular/material/snack-bar"
import { FamilyStatus, Genre, Role, TypeProf, UserStatus } from "src/app/core/models/enums"
import { UserDTO } from "src/app/core/models/user.models"
import { UserManagementService } from "src/app/core/services/user-management.service"


@Component({
  selector: "app-user-details",
  templateUrl: "./user-details-component.component.html",
  styleUrls: ["./user-details-component.component.scss"],
})
export class UserDetailsComponent implements OnInit {
  user: UserDTO | null = null
  isLoading = false
  error: string | null = null

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private userManagementService: UserManagementService,
    private snackBar: MatSnackBar,
  ) {}

  ngOnInit(): void {
    this.loadUserDetails()
  }

  loadUserDetails(): void {
    this.isLoading = true
    this.error = null

    const userId = this.route.snapshot.paramMap.get("id")
    if (!userId) {
      this.error = "معرف المستخدم غير صالح"
      this.isLoading = false
      return
    }


 
}}
