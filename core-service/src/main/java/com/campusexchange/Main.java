package com.campusexchange;

import com.sun.net.httpserver.Headers;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.*;
import java.util.concurrent.Executors;
import java.util.regex.Pattern;

/** Campus Exchange Core API server (port 8080). */
public final class Main {
    private static final Pattern CAMPUS_EMAIL = Pattern.compile("^[A-Za-z0-9._%+-]+@college\\.edu$");
    private static final Set<String> VALID_TYPES = Set.of("SELL", "EXCHANGE");
    private static final Set<String> VALID_STATUSES = Set.of("AVAILABLE", "SOLD");

    private final Store store;
    private final String jwtSecret;
    private final List<String> corsOrigins;

    public Main(Store store, String jwtSecret, List<String> corsOrigins) {
        this.store = store;
        this.jwtSecret = jwtSecret;
        this.corsOrigins = corsOrigins;
    }

    public static void main(String[] args) throws IOException {
        Map<String, String> env = loadDotEnv(Path.of(".env"));
        int port = Integer.parseInt(getConfig("PORT", env, "8080"));
        String jwtSecret = getConfig("JWT_SECRET", env, "campus-exchange-dev-secret-change-in-prod");
        String originsRaw = getConfig("CORS_ORIGINS", env, "http://localhost:5173");
        List<String> corsOrigins = Arrays.stream(originsRaw.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toList();

        Store store = new Store(Path.of("data", "db.json"));
        Main app = new Main(store, jwtSecret, corsOrigins);

        HttpServer server = HttpServer.create(new InetSocketAddress(port), 0);
        server.createContext("/", app::handle);
        server.setExecutor(Executors.newVirtualThreadPerTaskExecutor());
        server.start();
        System.out.println("Campus Exchange core-service listening on http://localhost:" + port);
    }

    private static String getConfig(String key, Map<String, String> env, String fallback) {
        String sys = System.getenv(key);
        if (sys != null && !sys.isBlank()) return sys;
        String fileVal = env.get(key);
        return (fileVal != null && !fileVal.isBlank()) ? fileVal : fallback;
    }

    private static Map<String, String> loadDotEnv(Path path) {
        Map<String, String> map = new HashMap<>();
        if (!Files.exists(path)) return map;
        try {
            for (String line : Files.readAllLines(path, StandardCharsets.UTF_8)) {
                String t = line.trim();
                if (t.isEmpty() || t.startsWith("#") || !t.contains("=")) continue;
                int idx = t.indexOf('=');
                map.put(t.substring(0, idx).trim(), t.substring(idx + 1).trim());
            }
        } catch (IOException ignored) {
        }
        return map;
    }

    private void handle(HttpExchange ex) throws IOException {
        addCorsHeaders(ex);
        String method = ex.getRequestMethod();
        if ("OPTIONS".equalsIgnoreCase(method)) {
            ex.sendResponseHeaders(204, -1);
            ex.close();
            return;
        }

        String path = ex.getRequestURI().getPath();
        try {
            if ("GET".equals(method) && "/health".equals(path)) {
                sendJson(ex, 200, Map.of("status", "ok", "service", "core-service"));
            } else if ("POST".equals(method) && "/api/auth/register".equals(path)) {
                handleRegister(ex);
            } else if ("POST".equals(method) && "/api/auth/login".equals(path)) {
                handleLogin(ex);
            } else if ("GET".equals(method) && "/api/users/me".equals(path)) {
                handleGetMe(ex);
            } else if ("PATCH".equals(method) && "/api/users/me".equals(path)) {
                handleUpdateMe(ex);
            } else if ("GET".equals(method) && path.startsWith("/api/users/")) {
                handleGetSellerProfile(ex, path.substring("/api/users/".length()));
            } else if ("GET".equals(method) && "/api/listings".equals(path)) {
                handleGetListings(ex);
            } else if ("POST".equals(method) && "/api/listings".equals(path)) {
                handleCreateListing(ex);
            } else if (path.startsWith("/api/listings/") && ("PATCH".equals(method) || "DELETE".equals(method))) {
                handleListingById(ex, method, path.substring("/api/listings/".length()));
            } else {
                sendError(ex, 404, "Not found");
            }
        } catch (IllegalArgumentException e) {
            sendError(ex, 400, e.getMessage());
        } catch (SecurityException e) {
            sendError(ex, 403, e.getMessage());
        } catch (Exception e) {
            e.printStackTrace();
            sendError(ex, 500, "Internal server error");
        }
    }

    private void handleRegister(HttpExchange ex) throws IOException {
        Map<String, Object> body = readJsonBody(ex);
        String name = reqString(body, "name");
        String email = reqString(body, "email");
        String password = reqString(body, "password");
        String department = optString(body, "department", "Other");
        int semester = reqInt(body, "semester", 1, 8);
        String phone = reqString(body, "phone").replaceAll("\\D", "");

        if (!CAMPUS_EMAIL.matcher(email).matches()) {
            sendError(ex, 400, "Use your campus email ending in @college.edu.");
            return;
        }
        if (password.length() < 8) {
            sendError(ex, 400, "Password must be at least 8 characters.");
            return;
        }
        if (phone.length() < 10 || phone.length() > 15) {
            sendError(ex, 400, "Enter a valid WhatsApp number with country code (digits only).");
            return;
        }

        Map<String, Object> user = store.registerUser(name, email, password, department, semester, phone);
        if (user == null) {
            sendError(ex, 409, "An account with this email already exists.");
            return;
        }
        String token = SecurityUtil.createJwt(((Number) user.get("id")).longValue(), (String) user.get("email"), jwtSecret);
        sendJson(ex, 201, Map.of("token", token, "user", Store.publicUser(user)));
    }

    private void handleLogin(HttpExchange ex) throws IOException {
        Map<String, Object> body = readJsonBody(ex);
        String email = reqString(body, "email");
        String password = reqString(body, "password");

        Map<String, Object> user = store.findUserByEmail(email);
        if (user == null || !SecurityUtil.verifyPassword(password, (String) user.get("passwordHash"))) {
            sendError(ex, 401, "Invalid email or password.");
            return;
        }
        String token = SecurityUtil.createJwt(((Number) user.get("id")).longValue(), (String) user.get("email"), jwtSecret);
        sendJson(ex, 200, Map.of("token", token, "user", Store.publicUser(user)));
    }

    private void handleGetMe(HttpExchange ex) throws IOException {
        Map<String, Object> user = requireAuth(ex);
        if (user == null) return;
        sendJson(ex, 200, Store.publicUser(user));
    }

    private void handleUpdateMe(HttpExchange ex) throws IOException {
        Map<String, Object> user = requireAuth(ex);
        if (user == null) return;

        Map<String, Object> body = readJsonBody(ex);
        String name = body.containsKey("name") ? reqString(body, "name") : null;
        String department = body.containsKey("department") ? reqString(body, "department") : null;
        Integer semester = body.containsKey("semester") ? reqInt(body, "semester", 1, 8) : null;
        String phone = null;
        if (body.containsKey("phone")) {
            phone = reqString(body, "phone").replaceAll("\\D", "");
            if (phone.length() < 10 || phone.length() > 15) {
                throw new IllegalArgumentException("Enter a valid WhatsApp number with country code (digits only).");
            }
        }
        String bio = body.containsKey("bio")
                ? (body.get("bio") == null ? "" : String.valueOf(body.get("bio")).trim())
                : null;
        if (bio != null && bio.length() > 240) {
            throw new IllegalArgumentException("Bio must be 240 characters or fewer.");
        }
        String avatarUrl = body.containsKey("avatarUrl")
                ? (body.get("avatarUrl") == null ? "" : String.valueOf(body.get("avatarUrl")).trim())
                : null;

        long userId = ((Number) user.get("id")).longValue();
        Map<String, Object> updated = store.updateUserProfile(userId, name, department, semester, phone, bio, avatarUrl);
        sendJson(ex, 200, updated);
    }

    private void handleGetSellerProfile(HttpExchange ex, String rawId) throws IOException {
        long sellerId;
        try {
            sellerId = Long.parseLong(rawId);
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException("Invalid user id");
        }
        Map<String, Object> user = store.findUserById(sellerId);
        if (user == null) {
            sendError(ex, 404, "User not found");
            return;
        }
        List<Map<String, Object>> sellerListings = store.queryListings(null, null, null, sellerId);
        sendJson(ex, 200, Map.of("user", Store.publicSellerProfile(user), "listings", sellerListings));
    }

    private void handleGetListings(HttpExchange ex) throws IOException {
        Map<String, String> q = parseQuery(ex.getRequestURI().getRawQuery());
        String department = q.get("department");
        String semester = q.get("semester");
        String category = q.get("category");
        String sellerIdRaw = q.get("sellerId");
        if (semester != null && !semester.isBlank()) {
            try {
                Integer.parseInt(semester.trim());
            } catch (NumberFormatException e) {
                throw new IllegalArgumentException("Invalid semester filter");
            }
        }
        Long sellerId = null;
        if (sellerIdRaw != null && !sellerIdRaw.isBlank()) {
            try {
                sellerId = Long.parseLong(sellerIdRaw.trim());
            } catch (NumberFormatException e) {
                throw new IllegalArgumentException("Invalid sellerId filter");
            }
        }
        sendJson(ex, 200, store.queryListings(department, semester, category, sellerId));
    }

    private void handleCreateListing(HttpExchange ex) throws IOException {
        Map<String, Object> user = requireAuth(ex);
        if (user == null) return;

        Map<String, Object> body = readJsonBody(ex);
        String title = reqString(body, "title");
        String description = reqString(body, "description");
        String listingType = optString(body, "listingType", "SELL").toUpperCase(Locale.ROOT);
        if (!VALID_TYPES.contains(listingType)) {
            throw new IllegalArgumentException("listingType must be SELL or EXCHANGE");
        }
        double price = 0;
        if ("SELL".equals(listingType)) {
            Object pObj = body.get("price");
            if (!(pObj instanceof Number n) || n.doubleValue() < 0) {
                throw new IllegalArgumentException("price must be a non-negative number");
            }
            price = n.doubleValue();
        }
        String category = reqString(body, "category");
        String department = reqString(body, "department");
        int semester = reqInt(body, "semester", 1, 8);

        List<String> imageUrls = new ArrayList<>();
        Object imgs = body.get("imageUrls");
        if (imgs instanceof List<?> list) {
            for (Object item : list) {
                if (item != null && !String.valueOf(item).isBlank()) {
                    imageUrls.add(String.valueOf(item).trim());
                }
            }
        }

        Map<String, Object> created = store.createListing(
                user, title, description, price, listingType, category, semester, department, imageUrls);
        sendJson(ex, 201, created);
    }

    private void handleListingById(HttpExchange ex, String method, String rawId) throws IOException {
        Map<String, Object> user = requireAuth(ex);
        if (user == null) return;

        long listingId;
        try {
            listingId = Long.parseLong(rawId);
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException("Invalid listing id");
        }
        long userId = ((Number) user.get("id")).longValue();

        if ("DELETE".equals(method)) {
            if (!store.deleteListing(listingId, userId)) {
                sendError(ex, 404, "Listing not found");
                return;
            }
            ex.sendResponseHeaders(204, -1);
            ex.close();
            return;
        }

        Map<String, Object> body = readJsonBody(ex);
        String status = reqString(body, "status").toUpperCase(Locale.ROOT);
        if (!VALID_STATUSES.contains(status)) {
            throw new IllegalArgumentException("status must be AVAILABLE or SOLD");
        }
        Map<String, Object> updated = store.updateListingStatus(listingId, userId, status);
        if (updated == null) {
            sendError(ex, 404, "Listing not found");
            return;
        }
        sendJson(ex, 200, updated);
    }

    private Map<String, Object> requireAuth(HttpExchange ex) throws IOException {
        String auth = ex.getRequestHeaders().getFirst("Authorization");
        if (auth == null || !auth.startsWith("Bearer ")) {
            sendError(ex, 401, "Authentication required.");
            return null;
        }
        Long userId = SecurityUtil.verifyJwtAndGetUserId(auth.substring(7).trim(), jwtSecret);
        if (userId == null) {
            sendError(ex, 401, "Invalid or expired token.");
            return null;
        }
        Map<String, Object> user = store.findUserById(userId);
        if (user == null) {
            sendError(ex, 401, "User no longer exists.");
            return null;
        }
        return user;
    }

    private void addCorsHeaders(HttpExchange ex) {
        String origin = ex.getRequestHeaders().getFirst("Origin");
        Headers h = ex.getResponseHeaders();
        if (origin != null && (corsOrigins.contains("*") || corsOrigins.contains(origin))) {
            h.set("Access-Control-Allow-Origin", origin);
        } else if (!corsOrigins.isEmpty()) {
            h.set("Access-Control-Allow-Origin", corsOrigins.get(0));
        }
        h.set("Vary", "Origin");
        h.set("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS");
        h.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
    }

    private Map<String, Object> readJsonBody(HttpExchange ex) throws IOException {
        try (InputStream is = ex.getRequestBody()) {
            byte[] bytes = is.readAllBytes();
            if (bytes.length == 0) throw new IllegalArgumentException("Request body is required");
            return JsonUtil.parseObject(new String(bytes, StandardCharsets.UTF_8));
        }
    }

    private static String reqString(Map<String, Object> body, String key) {
        Object v = body.get(key);
        if (v == null || String.valueOf(v).trim().isEmpty()) {
            throw new IllegalArgumentException(key + " is required");
        }
        return String.valueOf(v).trim();
    }

    private static String optString(Map<String, Object> body, String key, String fallback) {
        Object v = body.get(key);
        if (v == null || String.valueOf(v).trim().isEmpty()) return fallback;
        return String.valueOf(v).trim();
    }

    private static int reqInt(Map<String, Object> body, String key, int min, int max) {
        Object v = body.get(key);
        int n;
        if (v instanceof Number num) {
            n = num.intValue();
        } else if (v != null) {
            try {
                n = Integer.parseInt(String.valueOf(v).trim());
            } catch (NumberFormatException e) {
                throw new IllegalArgumentException(key + " must be an integer");
            }
        } else {
            throw new IllegalArgumentException(key + " is required");
        }
        if (n < min || n > max) {
            throw new IllegalArgumentException(key + " must be between " + min + " and " + max);
        }
        return n;
    }

    private static Map<String, String> parseQuery(String raw) {
        Map<String, String> map = new HashMap<>();
        if (raw == null || raw.isEmpty()) return map;
        for (String pair : raw.split("&")) {
            int idx = pair.indexOf('=');
            if (idx <= 0) continue;
            String k = URLDecoder.decode(pair.substring(0, idx), StandardCharsets.UTF_8);
            String v = URLDecoder.decode(pair.substring(idx + 1), StandardCharsets.UTF_8);
            map.put(k, v);
        }
        return map;
    }

    private static void sendError(HttpExchange ex, int status, String message) throws IOException {
        sendJson(ex, status, Map.of("message", message));
    }

    private static void sendJson(HttpExchange ex, int status, Object body) throws IOException {
        byte[] bytes = JsonUtil.stringify(body).getBytes(StandardCharsets.UTF_8);
        ex.getResponseHeaders().set("Content-Type", "application/json; charset=utf-8");
        ex.sendResponseHeaders(status, bytes.length);
        try (OutputStream os = ex.getResponseBody()) {
            os.write(bytes);
        }
    }
}
