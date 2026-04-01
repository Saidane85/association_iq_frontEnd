package iset.pfe.association_iqraa.Security;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.util.Collections;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.TimeUnit;

@Service
public class JwtBlacklistService {
    private final Set<String> blacklistedTokens = Collections.newSetFromMap(new ConcurrentHashMap<>());
    private final Map<String, Long> tokenExpirations = new ConcurrentHashMap<>();

    @Scheduled(fixedRate = 300000) // Cleanup every 5 minutes
    public void removeExpiredTokens() {
        long now = System.currentTimeMillis();
        blacklistedTokens.removeIf(token -> {
            Long expiration = tokenExpirations.get(token);
            if (expiration != null && expiration < now) {
                tokenExpirations.remove(token);
                return true;
            }
            return false;
        });
    }

    public void blacklistToken(String token, long expiresAt) {
        if (token != null && !token.isEmpty()) {
            blacklistedTokens.add(token);
            tokenExpirations.put(token, expiresAt);
        }
    }

    public boolean isTokenBlacklisted(String token) {
        if (token == null || token.isEmpty()) {
            return false;
        }
        
        Long expiration = tokenExpirations.get(token);
        if (expiration != null && expiration < System.currentTimeMillis()) {
            // Token is expired, remove it from blacklist
            blacklistedTokens.remove(token);
            tokenExpirations.remove(token);
            return false;
        }
        
        return blacklistedTokens.contains(token);
    }

    public void removeFromBlacklist(String token) {
        if (token != null && !token.isEmpty()) {
            blacklistedTokens.remove(token);
            tokenExpirations.remove(token);
        }
    }
} 