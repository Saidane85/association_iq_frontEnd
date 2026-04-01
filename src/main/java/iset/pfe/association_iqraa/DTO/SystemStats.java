package iset.pfe.association_iqraa.DTO;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * DTO class representing system statistics.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class SystemStats {
    private long totalUsers;
    private long totalTeachers;
    private long totalAgents;
    private long totalStudents;
    private long totalClasses;
    private long totalRooms;
    private long totalSessions;
    private long activeSessions;
    private long totalCategories;
    private long totalLevels;
    private String systemStatus;
    private String lastBackup;
    private String uptime;
} 