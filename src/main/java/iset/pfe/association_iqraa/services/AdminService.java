package iset.pfe.association_iqraa.services;

import iset.pfe.association_iqraa.DTO.AgentRegistrationRequest;
import iset.pfe.association_iqraa.DTO.SystemStats;
import iset.pfe.association_iqraa.DTO.TeacherRegistrationRequest;
import iset.pfe.association_iqraa.entities.User;
import org.springframework.data.domain.Page;

/**
 * Service interface for administrative operations.
 */
public interface AdminService {
    /**
     * Register a new agent in the system.
     *
     * @param request The agent registration request
     * @return The username of the created agent
     */
    String registerAgent(AgentRegistrationRequest request);

    /**
     * Register a new teacher in the system.
     *
     * @param request The teacher registration request
     * @return The username of the created teacher
     */
    String registerTeacher(TeacherRegistrationRequest request);

    /**
     * Get all users with pagination
     * @param page Page number
     * @param size Page size
     * @return Page of users
     */
    Page<User> getAllUsers(int page, int size);

    /**
     * Get system statistics
     * @return System statistics
     */
    SystemStats getSystemStats();
} 