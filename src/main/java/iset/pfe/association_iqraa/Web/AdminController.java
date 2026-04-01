package iset.pfe.association_iqraa.Web;

import iset.pfe.association_iqraa.DTO.AgentRegistrationRequest;
import iset.pfe.association_iqraa.DTO.ApiResponse;
import iset.pfe.association_iqraa.DTO.TeacherRegistrationRequest;
import iset.pfe.association_iqraa.entities.User;
import iset.pfe.association_iqraa.services.AdminService;
import jakarta.validation.Valid;
import lombok.AllArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

/**
 * Controller for handling administrative operations.
 * All endpoints require ADMIN role access.
 */
@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
@AllArgsConstructor
@Validated
@Slf4j
public class AdminController {

    private final AdminService adminService;

    /**
     * Register a new agent in the system.
     *
     * @param request The agent registration request containing agent details
     * @return ResponseEntity containing the registration result
     */
    @PostMapping("/register/agent")
    public ResponseEntity<ApiResponse<String>> registerAgent(@Valid @RequestBody AgentRegistrationRequest request) {
        try {
            log.info("Attempting to register new agent: {}", request.getEmail());
            String username = adminService.registerAgent(request);
            log.info("Agent registered successfully: {}", username);
            return ResponseEntity.ok(
                new ApiResponse<>(
                    true,
                    "Agent registered successfully. Credentials have been sent to the agent's email.",
                    username
                )
            );
        } catch (Exception e) {
            log.error("Failed to register agent: {}", e.getMessage(), e);
            return ResponseEntity.badRequest().body(
                new ApiResponse<>(
                    false,
                    "Failed to register agent: " + e.getMessage(),
                    null
                )
            );
        }
    }

    /**
     * Register a new teacher in the system.
     *
     * @param request The teacher registration request containing teacher details
     * @return ResponseEntity containing the registration result
     */
    @PostMapping("/register/teacher")
    public ResponseEntity<ApiResponse<String>> registerTeacher(@Valid @RequestBody TeacherRegistrationRequest request) {
        try {
            log.info("Attempting to register new teacher: {}", request.getEmail());
            String username = adminService.registerTeacher(request);
            log.info("Teacher registered successfully: {}", username);
            return ResponseEntity.ok(
                new ApiResponse<>(
                    true,
                    "Teacher registered successfully. Credentials have been sent to the teacher's email.",
                    username
                )
            );
        } catch (Exception e) {
            log.error("Failed to register teacher: {}", e.getMessage(), e);
            return ResponseEntity.badRequest().body(
                new ApiResponse<>(
                    false,
                    "Failed to register teacher: " + e.getMessage(),
                    null
                )
            );
        }
    }

    /**
     * Retrieve a paginated list of all users in the system.
     *
     * @param page The page number (0-based)
     * @param size The number of items per page
     * @return ResponseEntity containing the paginated list of users
     */
    @GetMapping("/users")
    public ResponseEntity<ApiResponse<Page<User>>> getAllUsers(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        try {
            log.info("Fetching users - page: {}, size: {}", page, size);
            Page<User> users = adminService.getAllUsers(page, size);
            return ResponseEntity.ok(
                new ApiResponse<>(
                    true,
                    "Users retrieved successfully",
                    users
                )
            );
        } catch (Exception e) {
            log.error("Failed to retrieve users: {}", e.getMessage(), e);
            return ResponseEntity.badRequest().body(
                new ApiResponse<>(
                    false,
                    "Failed to retrieve users: " + e.getMessage(),
                    null
                )
            );
        }
    }

    /**
     * Retrieve system statistics.
     *
     * @return ResponseEntity containing system statistics
     */
    @GetMapping("/stats")
    public ResponseEntity<ApiResponse<SystemStats>> getSystemStats() {
        try {
            log.info("Fetching system statistics");
            SystemStats stats = adminService.getSystemStats();
            return ResponseEntity.ok(
                new ApiResponse<>(
                    true,
                    "System stats retrieved successfully",
                    stats
                )
            );
        } catch (Exception e) {
            log.error("Failed to retrieve system stats: {}", e.getMessage(), e);
            return ResponseEntity.badRequest().body(
                new ApiResponse<>(
                    false,
                    "Failed to retrieve system stats: " + e.getMessage(),
                    null
                )
            );
        }
    }
} 