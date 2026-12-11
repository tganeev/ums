package ru.bagsurb.ums.config;

import jakarta.servlet.*;
import jakarta.servlet.http.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.util.AntPathMatcher;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

@Component
public class AuthFilter implements Filter {
    private final String secret;
    private final AntPathMatcher matcher = new AntPathMatcher();

    public AuthFilter(@Value("${app.jwt.secret:ums-secret}") String secret) {
        this.secret = secret;
    }

    @Override
    public void doFilter(ServletRequest request, ServletResponse response, FilterChain chain)
            throws IOException, ServletException {
        HttpServletRequest req = (HttpServletRequest) request;
        HttpServletResponse res = (HttpServletResponse) response;
        String path = req.getRequestURI();
        String method = req.getMethod();

        if ("OPTIONS".equalsIgnoreCase(method)) {
            chain.doFilter(request, response);
            return;
        }

        String auth = req.getHeader("Authorization");
        String token = null;
        if (auth != null && auth.startsWith("Bearer ")) token = auth.substring(7).trim();
        if (token == null || token.isEmpty()) {
            if (req.getCookies() != null) {
                for (Cookie c : req.getCookies()) {
                    if ("ums_token".equals(c.getName())) { token = c.getValue(); break; }
                }
            }
        }
        String user = verify(token);
        if (user != null) req.setAttribute("authUser", user);

        // public endpoints
        if (matcher.match("/api/auth/login", path) || matcher.match("/api/health", path)
                || !path.startsWith("/api/")) {
            chain.doFilter(request, response);
            return;
        }

        if (user == null) {
            res.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            res.setContentType("application/json;charset=UTF-8");
            res.getWriter().write("{\"error\":\"Unauthorized\"}");
            return;
        }
        chain.doFilter(request, response);
    }

    public String issueToken(String username) {
        long exp = System.currentTimeMillis() + 1000L * 60 * 60 * 24 * 7; // 7 days
        String payload = username + "|" + exp;
        String payloadB64 = b64(payload.getBytes(StandardCharsets.UTF_8));
        String sig = sign(payloadB64);
        return payloadB64 + "." + sig;
    }

    public String verify(String token) {
        if (token == null || token.isEmpty()) return null;
        int dot = token.lastIndexOf('.');
        if (dot <= 0) return null;
        String payloadB64 = token.substring(0, dot);
        String sig = token.substring(dot + 1);
        if (!sign(payloadB64).equals(sig)) return null;
        try {
            String payload = new String(Base64.getUrlDecoder().decode(payloadB64), StandardCharsets.UTF_8);
            int sep = payload.lastIndexOf('|');
            if (sep <= 0) return null;
            String user = payload.substring(0, sep);
            long exp = Long.parseLong(payload.substring(sep + 1));
            if (System.currentTimeMillis() > exp) return null;
            return user;
        } catch (Exception e) {
            return null;
        }
    }

    private String sign(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] raw = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            return b64(raw);
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }

    private static String b64(byte[] bytes) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
