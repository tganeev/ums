package ru.bagsurb.ums.controller;

import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import ru.bagsurb.ums.config.AuthFilter;
import ru.bagsurb.ums.dto.LoginRequest;
import ru.bagsurb.ums.dto.LoginResponse;
import ru.bagsurb.ums.repository.UserRepository;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {
    private final UserRepository userRepository;
    private final AuthFilter authFilter;

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest req) {
        if (req == null || req.getUsername() == null || req.getPassword() == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Введите логин и пароль"));
        }
        return userRepository.findByUsername(req.getUsername().trim())
                .filter(u -> u.getPassword().equals(req.getPassword()))
                .<ResponseEntity<?>>map(u -> ResponseEntity.ok(
                        LoginResponse.builder().token(authFilter.issueToken(u.getUsername())).username(u.getUsername()).build()))
                .orElseGet(() -> ResponseEntity.status(401).body(Map.of("error", "Неверный логин или пароль")));
    }

    @GetMapping("/me")
    public ResponseEntity<?> me(HttpServletRequest request) {
        Object user = request.getAttribute("authUser");
        if (user == null) {
            // try manual verify for /me which is also under /api/auth but not excluded by filter public rule? /api/auth/** is public in filter
            String auth = request.getHeader("Authorization");
            String token = auth != null && auth.startsWith("Bearer ") ? auth.substring(7).trim() : null;
            if (token == null && request.getCookies() != null) {
                for (var c : request.getCookies()) if ("ums_token".equals(c.getName())) { token = c.getValue(); break; }
            }
            user = authFilter.verify(token);
        }
        if (user == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        return ResponseEntity.ok(Map.of("username", user.toString()));
    }
}
