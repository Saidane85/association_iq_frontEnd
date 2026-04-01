import { Component, OnInit, ViewChild, AfterViewInit, ChangeDetectorRef } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatPaginator, PageEvent } from '@angular/material/paginator';
import { MatDialog } from '@angular/material/dialog';
import { Role, Genre, FamilyStatus, TypeProf, UserStatus, AssignmentStatus } from 'src/app/core/models/enums';
import { UserDTO } from 'src/app/core/models/user.models';
import { UserManagementService, PaginatedResponse } from 'src/app/core/services/user-management.service';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environments/environment';
import { CategorySelectionDialogComponent } from '../system-management/category-selection-dialog/category-selection-dialog.component';

@Component({
  selector: 'app-user-management',
  templateUrl: './user-management.component.html',
  styleUrls: ['./user-management.component.scss'],
})
export class UserManagementComponent implements OnInit, AfterViewInit {
  compactColumns = ["userInfo", "contact", "role", "status", "actions"]

  // Selected user for details panel
  selectedUser: any = null
  users: UserDTO[] = [];
  filteredUsers: UserDTO[] = [];
  loadingUsers = new Set<number>();
  error: string | null = null;
  searchTerm = '';
  searchPhone = '';
  filterRole: Role | '' = '';
  filterStatus: 'all' | 'active' | 'inactive' = 'all';
  private previousFilterRole: Role | '' = '';
  private previousFilterStatus: 'all' | 'active' | 'inactive' = 'all';
  roles = Object.values(Role);
  displayedColumns: string[] = [
    'name',
    'username',
    'email',
    'phone',
    'role',
    'cin',
    'dateNaissance',
    'genre',
    'parentName',
    'medicalConditions',
    'categoryEnrollments',
    'status',
    'actions',
  ];
  selectUser(user: any) {
    this.selectedUser = this.selectedUser?.id === user.id ? null : user
  }
  totalElements = 0;
  pageSize = 10;
  pageIndex = 0;
  pageSizeOptions = [5, 10, 25, 50];

  @ViewChild(MatPaginator) paginator!: MatPaginator;

  constructor(
    private userService: UserManagementService,
    private snackBar: MatSnackBar,
    private http: HttpClient,
    private dialog: MatDialog,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadUsers();
  }

  ngAfterViewInit(): void {
    console.log('Table rendered, filteredUsers:', this.filteredUsers);
    this.cdr.detectChanges();
  }

  loadUsers(): void {
    console.log('loadUsers: isLoading=', this.loadingUsers.size > 0, 'error=', this.error);
    this.loadingUsers.clear();
    this.error = null;
    let active: boolean | undefined;
    if (this.filterStatus === 'active') {
      active = true;
    } else if (this.filterStatus === 'inactive') {
      active = false;
    }
    const role = this.filterRole || undefined;
    this.userService.getAllUsers(this.pageIndex, this.pageSize, active, role).subscribe({
      next: (response: PaginatedResponse<UserDTO>) => {
        console.log('Loaded users:', response.content.map(u => ({
          id: u.id,
          role: u.role,
          active: u.active,
          categoryEnrollments: u.categoryEnrollments
        })));
        this.users = response.content.map((user) => ({
          ...user,
          parentName: user.parentName || (user.role === Role.CANDIDATE ? 'لا يوجد والدين مسجلين' : '-'),
          categoryEnrollments: user.categoryEnrollments || []
        }));
        this.totalElements = response.totalElements;
        this.applyFilters();
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('loadUsers error:', err);
        this.error = 'حدث خطأ أثناء تحميل المستخدمين: ' + (err.error?.message || err.message);
        this.snackBar.open(this.error, 'إغلاق', { duration: 5000 });
        this.cdr.detectChanges();
      },
    });
  }

  handlePageEvent(event: PageEvent): void {
    this.pageIndex = event.pageIndex;
    this.pageSize = event.pageSize;
    this.loadUsers();
  }

  applyFilters(): void {
    console.log('Filter inputs:', { searchTerm: this.searchTerm, searchPhone: this.searchPhone, filterRole: this.filterRole, filterStatus: this.filterStatus });
    const roleChanged = this.filterRole !== this.previousFilterRole;
    const statusChanged = this.filterStatus !== this.previousFilterStatus;
    if (roleChanged || statusChanged) {
      this.previousFilterRole = this.filterRole;
      this.previousFilterStatus = this.filterStatus;
      this.pageIndex = 0;
      this.loadUsers();
    } else {
      this.filteredUsers = this.users.filter((user) => {
        console.log('Filtering user:', user);
        const matchesName =
          !this.searchTerm ||
          (user.prenom?.toLowerCase()?.includes(this.searchTerm.toLowerCase()) ||
            user.nom?.toLowerCase()?.includes(this.searchTerm.toLowerCase()) ||
            user.username?.toLowerCase()?.includes(this.searchTerm.toLowerCase()) ||
            false);
        const matchesPhone = !this.searchPhone || (user.telephone && user.telephone.includes(this.searchPhone));
        return matchesName && matchesPhone;
      });
      console.log('Filtered users:', this.filteredUsers);
      if (this.paginator) {
        this.paginator.firstPage();
      }
      this.totalElements = this.filteredUsers.length;
      this.cdr.detectChanges();
    }
  }

  getRoleLabel(role: Role): string {
    switch (role) {
      case Role.ADMIN:
        return 'مدير';
      case Role.AGENT:
        return 'وكيل';
      case Role.CANDIDATE:
        return 'مترشح';
      case Role.PARENT:
        return 'ولي أمر';
      case Role.ENSEIGNANT:
        return 'معلم';
      default:
        return 'غير معروف';
    }
  }

  getGenreLabel(genre: Genre | undefined): string {
    if (!genre) return '-';
    switch (genre) {
      case Genre.HOMME:
        return 'ذكر';
      case Genre.FEMME:
        return 'أنثى';
      default:
        return '-';
    }
  }

  getFamilyStatusLabel(familyStatus: FamilyStatus | undefined): string {
    if (!familyStatus) return '-';
    switch (familyStatus) {
      case FamilyStatus.NORMAL:
        return 'عادية';
      case FamilyStatus.DIVORCED_PARENTS:
        return 'متزوج';
      case FamilyStatus.LARGE_FAMILY:
        return 'عائلة كبيرة';
      case FamilyStatus.ORPHAN:
        return 'يتيم';
      default:
        return '-';
    }
  }

  getTypeProfLabel(typeProf: TypeProf | undefined): string {
    if (!typeProf) return '-';
    switch (typeProf) {
      case TypeProf.PRINCIPAL:
        return 'أساسي';
      case TypeProf.REMPLACANT:
        return 'بديل';
      default:
        return '-';
    }
  }

  getCategoryEnrollmentsLabel(enrollments: { categoryName?: string; academicYear?: string; status: AssignmentStatus }[] | undefined): string {
    if (!enrollments || enrollments.length === 0) {
      console.log('No enrollments found:', enrollments);
      return 'لا توجد تسجيلات';
    }
    return enrollments
      .map((e) => `${e.categoryName || 'غير معروف'} (${e.academicYear || 'غير محدد'}) [${this.getAssignmentStatusLabel(e.status)}]`)
      .join(', ');
  }

  getAssignmentStatusLabel(status: AssignmentStatus): string {
    switch (status) {
      case AssignmentStatus.PENDING_ASSIGNMENT:
        return 'قيد الانتظار';
      case AssignmentStatus.ASSIGNED:
        return 'معين';
      case AssignmentStatus.GRADUATED:
        return 'متخرج';
      default:
        return 'غير معروف';
    }
  }

  formatDate(date: Date | undefined): string {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('ar-SA');
  }

  toggleUserStatus(user: UserDTO): void {
    if (!user.id) {
      console.error('User ID is undefined:', user);
      this.snackBar.open('خطأ: معرف المستخدم غير موجود', 'إغلاق', { duration: 5000 });
      return;
    }
    console.log('Button clicked for toggleUserStatus:', user);
    this.loadingUsers.add(user.id);
    this.cdr.detectChanges();
    const action = user.active
      ? this.userService.softDeleteUser(user.id.toString())
      : this.userService.restoreUser(user.id.toString());
    action.subscribe({
      next: (response) => {
        console.log('toggleUserStatus response:', response);
        this.loadUsers();
        this.snackBar.open(
          user.active ? 'تم تعطيل الحساب بنجاح' : 'تم تفعيل الحساب بنجاح',
          'إغلاق',
          { duration: 3000 }
        );
        this.loadingUsers.delete(user.id);
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('toggleUserStatus error:', err);
        this.loadingUsers.delete(user.id);
        this.snackBar.open(err.error?.message || 'حدث خطأ أثناء تغيير حالة الحساب', 'إغلاق', { duration: 5000 });
        this.cdr.detectChanges();
      },
    });
  }

  printCredentials(user: UserDTO): void {
    if (!user.username) {
      console.error('User username is undefined:', user);
      this.snackBar.open('خطأ: اسم المستخدم غير موجود', 'إغلاق', { duration: 5000 });
      return;
    }
    console.log('Button clicked for printCredentials:', user);
    this.loadingUsers.add(user.id);
    this.cdr.detectChanges();
    const endpoint =
      user.role === Role.PARENT
        ? `${environment.apiUrl}/users/${user.username}/family-credentials`
        : `${environment.apiUrl}/users/${user.username}/credentials`;
    this.http.get(endpoint, { responseType: 'text' }).subscribe({
      next: (htmlContent) => {
        console.log('printCredentials response received');
        const printWindow = window.open('', '_blank');
        if (printWindow) {
          printWindow.document.write(htmlContent);
          printWindow.document.close();
          printWindow.focus();
          printWindow.print();
        } else {
          this.snackBar.open('يرجى السماح بفتح النوافذ المنبثقة للطباعة', 'إغلاق', {
            duration: 5000,
          });
        }
        this.loadingUsers.delete(user.id);
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('printCredentials error:', err);
        this.loadingUsers.delete(user.id);
        this.snackBar.open(err.error?.error || 'حدث خطأ أثناء تحميل بطاقة بيانات الدخول', 'إغلاق', { duration: 5000 });
        this.cdr.detectChanges();
      },
    });
  }

  addCategoryToCandidate(user: UserDTO): void {
    console.log('Button clicked for addCategoryToCandidate:', user);
    if (!user.role) {
      console.error('User role is undefined:', user);
      this.snackBar.open('خطأ: دور المستخدم غير موجود', 'إغلاق', { duration: 5000 });
      return;
    }
    if (user.role !== Role.CANDIDATE) {
      console.log('User is not a CANDIDATE, role:', user.role);
      this.snackBar.open('يمكن إضافة فئة فقط للمترشحين', 'إغلاق', { duration: 5000 });
      return;
    }
    const dialogRef = this.dialog.open(CategorySelectionDialogComponent, {
      width: '400px',
      data: { candidateId: user.id },
    });
    dialogRef.afterClosed().subscribe((categoryId) => {
      if (categoryId) {
        console.log('Adding category ID:', categoryId, 'for user ID:', user.id);
        this.loadingUsers.add(user.id);
        this.cdr.detectChanges();
        this.userService.addCategoryToCandidate(user.id, categoryId).subscribe({
          next: (response) => {
            console.log('addCategoryToCandidate response:', response);
            this.loadUsers();
            this.snackBar.open('تم إضافة الفئة بنجاح', 'إغلاق', { duration: 3000 });
            this.loadingUsers.delete(user.id);
            this.cdr.detectChanges();
          },
          error: (err) => {
            console.error('addCategoryToCandidate error:', err);
            this.loadingUsers.delete(user.id);
            this.snackBar.open(err.error?.message || 'حدث خطأ أثناءإضافة الفئة', 'إغلاق', { duration: 5000 });
            this.cdr.detectChanges();
          },
        });
      }
    });
  }
  getRoleIcon(role: Role): string {
  switch (role) {
    case Role.ADMIN: return 'admin_panel_settings';
    case Role.AGENT: return 'support_agent';
    case Role.CANDIDATE: return 'school';
    case Role.PARENT: return 'family_restroom';
    case Role.ENSEIGNANT: return 'person';
    default: return 'person';
  }
}
}