package iset.pfe.association_iqraa.services.impl;

import iset.pfe.association_iqraa.DTO.AgentRegistrationRequest;
import iset.pfe.association_iqraa.DTO.SystemStats;
import iset.pfe.association_iqraa.DTO.TeacherRegistrationRequest;
import iset.pfe.association_iqraa.entities.User;
import iset.pfe.association_iqraa.repositories.UserRepository;
import iset.pfe.association_iqraa.services.AdminService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.Random;

/**
 * Implementation of the AdminService interface.
 */
@Service
@RequiredArgsConstructor
public class AdminServiceImpl implements AdminService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private static final String ALPHA_NUMERIC_STRING = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    private static final Random RANDOM = new Random();

    @Override
    @Transactional
    public String registerAgent(AgentRegistrationRequest request) {
        // Check if email already exists
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new IllegalArgumentException("Email already exists");
        }

        // Generate username and password
        String username = generateUsername(request.getNom(), request.getPrenom());
        String password = generateRandomPassword();

        // Create new user
        User user = new User();
        user.setUsername(username);
        user.setEmail(request.getEmail());
        user.setPassword(passwordEncoder.encode(password));
        user.setNom(request.getNom());
        user.setPrenom(request.getPrenom());
        user.setRole("AGENT");
        user.setPhoneNumber(request.getPhoneNumber());
        user.setAddress(request.getAddress());
        user.setCin(request.getCin());
        user.setPosition(request.getPosition());
        user.setEnabled(true);

        // Save user
        userRepository.save(user);

        // Send email with credentials
        sendCredentialsEmail(request.getEmail(), username, password);
        
        return username;
    }

    @Override
    @Transactional
    public String registerTeacher(TeacherRegistrationRequest request) {
        // Check if email already exists
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new IllegalArgumentException("Email already exists");
        }

        // Generate username and password
        String username = generateUsername(request.getNom(), request.getPrenom());
        String password = generateRandomPassword();

        // Create new user
        User user = new User();
        user.setUsername(username);
        user.setEmail(request.getEmail());
        user.setPassword(passwordEncoder.encode(password));
        user.setNom(request.getNom());
        user.setPrenom(request.getPrenom());
        user.setRole("TEACHER");
        user.setPhoneNumber(request.getPhoneNumber());
        user.setAddress(request.getAddress());
        user.setCin(request.getCin());
        user.setEnabled(true);

        // Save user
        userRepository.save(user);

        // Send email with credentials
        sendCredentialsEmail(request.getEmail(), username, password);
        
        return username;
    }

    @Override
    public Page<User> getAllUsers(int page, int size) {
        return userRepository.findAll(PageRequest.of(page, size));
    }

    @Override
    public SystemStats getSystemStats() {
        SystemStats stats = new SystemStats();
        stats.setTotalUsers(userRepository.count());
        stats.setTotalTeachers(userRepository.countByRole("TEACHER"));
        stats.setTotalAgents(userRepository.countByRole("AGENT"));
        stats.setTotalStudents(userRepository.countByRole("STUDENT"));
        
        // Set default values for other stats
        stats.setSystemStatus("OPERATIONAL");
        stats.setLastBackup(LocalDateTime.now().minus(1, ChronoUnit.DAYS).toString());
        stats.setUptime("7 days");
        
        return stats;
    }

    private String generateUsername(String nom, String prenom) {
        String baseUsername = (nom + "." + prenom).toLowerCase()
                .replaceAll("[^a-z0-9]", "");
        
        if (baseUsername.length() < 3) {
            throw new IllegalArgumentException("Name is too short to generate a valid username");
        }
        
        String username = baseUsername;
        int counter = 1;
        
        while (userRepository.existsByUsername(username)) {
            username = baseUsername + counter;
            counter++;
        }
        
        return username;
    }

    private String generateRandomPassword() {
        StringBuilder password = new StringBuilder();
        for (int i = 0; i < 8; i++) {
            int index = RANDOM.nextInt(ALPHA_NUMERIC_STRING.length());
            password.append(ALPHA_NUMERIC_STRING.charAt(index));
        }
        return password.toString();
    }

    private void sendCredentialsEmail(String email, String username, String password) {
        // TODO: Implement email sending logic
        // You can use JavaMailSender or any other email service
        // Example:
        // emailService.sendEmail(
        //     email,
        //     "Your Account Credentials",
        //     "Username: " + username + "\nPassword: " + password
        // );
    }
} 