package com.campusexchange;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.Instant;
import java.util.*;

/** Thread-safe JSON-backed persistence for users and campus listings. */
public final class Store {
    private final Path dbPath;
    private long nextUserId = 1;
    private long nextListingId = 1;
    private final List<Map<String, Object>> users = new ArrayList<>();
    private final List<Map<String, Object>> listings = new ArrayList<>();

    public Store(Path dbPath) {
        this.dbPath = dbPath;
        loadOrSeed();
    }

    @SuppressWarnings("unchecked")
    private synchronized void loadOrSeed() {
        if (Files.exists(dbPath)) {
            try {
                String raw = Files.readString(dbPath, StandardCharsets.UTF_8);
                Map<String, Object> root = JsonUtil.parseObject(raw);
                nextUserId = ((Number) root.getOrDefault("nextUserId", 1L)).longValue();
                nextListingId = ((Number) root.getOrDefault("nextListingId", 1L)).longValue();
                Object uObj = root.get("users");
                if (uObj instanceof List<?> ul) {
                    for (Object item : ul) users.add(new LinkedHashMap<>((Map<String, Object>) item));
                }
                Object lObj = root.get("listings");
                if (lObj instanceof List<?> ll) {
                    for (Object item : ll) listings.add(new LinkedHashMap<>((Map<String, Object>) item));
                }
                return;
            } catch (Exception e) {
                System.err.println("Failed to load db.json, re-seeding: " + e.getMessage());
                users.clear();
                listings.clear();
            }
        }
        seedDefaults();
        save();
    }

    private void seedDefaults() {
        Map<String, Object> aarav = createUserInternal(
                "Aarav Sharma", "aarav@college.edu", "campus1234", "CSE", 5, "919876543210",
                "CSE undergrad selling clean textbooks, electronics, and organized semester notes.", "");
        Map<String, Object> diya = createUserInternal(
                "Diya Nair", "diya@college.edu", "campus1234", "ECE", 4, "919812345678",
                "Hardware tinkerer in ECE. Open to swapping microcontrollers and lab gear.", "");
        Map<String, Object> rohan = createUserInternal(
                "Rohan Verma", "rohan@college.edu", "campus1234", "ME", 6, "919823456789",
                "Mechanical student passing on 1st-year drafting sets, physics books, and lab coats.", "");
        Map<String, Object> ananya = createUserInternal(
                "Ananya Iyer", "ananya@college.edu", "campus1234", "EEE", 4, "919834567890",
                "EEE student trading multimeters, soldering stations, and tabbed exam binders.", "");

        createListingInternal(rohan,
                "Fundamentals of Physics (Halliday & Resnick) + Handouts",
                "Hardcover edition with clean pages plus printed mechanics and electromagnetism course handouts.",
                380, "SELL", "Books", 1, "ME", List.of("/images/physics-textbook.jpg"));
        createListingInternal(rohan,
                "White Cotton Lab Coat (Size M, Clean)",
                "Full-sleeve cotton lab coat worn for one semester of Chemistry & Workshop labs.",
                260, "SELL", "Other", 1, "Other", List.of("/images/lab-coat.jpg"));
        createListingInternal(diya,
                "Casio fx-991EX Classwiz Scientific Calculator",
                "Authentic Casio scientific calculator in great condition, solar + battery both working.",
                650, "SELL", "Lab Equipment", 2, "ECE", List.of("/images/casio-calculator.jpg"));
        createListingInternal(rohan,
                "Precision Drafting Compass Set + Technical Ruler",
                "Complete engineering drawing instruments with metal dividers, ruler, and scales.",
                320, "SELL", "Stationery", 2, "ME", List.of("/images/drafting-kit.jpg"));
        createListingInternal(aarav,
                "Data Structures & Algorithms Spiral Notes",
                "Handwritten spiral-bound lecture notes covering trees, graphs, and DP with solved PYQs.",
                120, "SELL", "Notes", 3, "CSE", List.of("/images/spiral-notes.jpg"));
        createListingInternal(rohan,
                "Rechargeable LED Study Desk Lamp",
                "Compact cordless LED table lamp with warm & bright modes for late-night hostel study.",
                340, "SELL", "Other", 3, "Other", List.of("/images/desk-lamp.jpg"));
        createListingInternal(diya,
                "Arduino Uno + Breadboard & Jumper Wires",
                "Mounted Arduino Uno R3 on acrylic base with full breadboard and jumper wire bundle. Tested.",
                0, "EXCHANGE", "Electronics", 4, "ECE", List.of("/images/arduino-kit.jpg", "/images/jumper-wires.jpg"));
        createListingInternal(ananya,
                "ANENG AN870 Digital Multimeter + Probes & Case",
                "True-RMS auto-ranging multimeter with zip carrying pouch, test leads, and alligator clips.",
                480, "SELL", "Lab Equipment", 4, "EEE", List.of("/images/multimeter-1.jpg", "/images/multimeter-2.jpg"));
        createListingInternal(ananya,
                "Ring Binder with Tabbed Exam Prep Notes",
                "Thick D-ring binder organized with yellow section dividers for Structural & Circuit prep.",
                140, "SELL", "Notes", 4, "CE", List.of("/images/study-binder.jpg"));
        createListingInternal(ananya,
                "Hakko 936 ESD Soldering Station + Iron Stand",
                "Temperature-controlled soldering station with iron holder and sponge tray. Works reliably.",
                850, "SELL", "Lab Equipment", 5, "EEE", List.of("/images/soldering-station.jpg"));
        createListingInternal(aarav,
                "Logitech M705 Wireless Mouse + Unifying Receiver",
                "Ergonomic wireless mouse with hyper-fast scroll wheel and USB nano receiver included.",
                550, "SELL", "Electronics", 5, "CSE", List.of("/images/logitech-mouse.jpg"));
        createListingInternal(aarav,
                "Raspberry Pi 4 Model B (4GB RAM, Boxed)",
                "Lightly used for an IoT mini-project, comes in original retail box.",
                2400, "SELL", "Electronics", 6, "CSE", List.of("/images/raspberry-pi-4.jpg"));
        createListingInternal(ananya,
                "Wacom Intuos Pen Drawing Tablet + Stylus",
                "Great for CAD sketching, circuit annotations, and digital note-taking. USB cable attached.",
                1850, "SELL", "Stationery", 6, "CE", List.of("/images/wacom-tablet.jpg"));
        createListingInternal(aarav,
                "Split Ergonomic Mechanical Keyboard (Bamboo Case)",
                "Custom wired split keyboard with tactile switches. Open to swapping for an SSD or monitor.",
                0, "EXCHANGE", "Electronics", 7, "CSE", List.of("/images/ergo-keyboard.jpg"));
        createListingInternal(diya,
                "Logitech G903 Lightspeed Wireless Mouse + Receiver",
                "Responsive wireless mouse with USB dongle, great for CAD and final-year project setups.",
                1600, "SELL", "Electronics", 7, "ECE", List.of("/images/logitech-g903.jpg"));
        createListingInternal(aarav,
                "SanDisk Extreme Portable SSD (1TB, USB-C)",
                "Rugged external NVMe SSD used for capstone ML datasets, wiped and tested healthy.",
                3200, "SELL", "Electronics", 8, "CSE", List.of("/images/sandisk-ssd.jpg"));
        createListingInternal(rohan,
                "The C Programming Language (Kernighan & Ritchie, 2nd Ed.)",
                "Classic ANSI C reference paperback (Spanish/Intl edition), crisp pages for interview prep.",
                290, "SELL", "Books", 8, "CSE", List.of("/images/c-book.jpg"));
    }

    private Map<String, Object> createUserInternal(
            String name, String email, String password, String department, int semester,
            String phone, String bio, String avatarUrl) {
        Map<String, Object> u = new LinkedHashMap<>();
        u.put("id", nextUserId++);
        u.put("name", name);
        u.put("email", email.toLowerCase(Locale.ROOT));
        u.put("passwordHash", SecurityUtil.hashPassword(password));
        u.put("department", department);
        u.put("semester", semester);
        u.put("phone", phone.replaceAll("\\D", ""));
        u.put("bio", bio == null ? "" : bio);
        u.put("avatarUrl", avatarUrl == null ? "" : avatarUrl);
        u.put("createdAt", Instant.now().toString());
        users.add(u);
        return u;
    }

    private Map<String, Object> createListingInternal(
            Map<String, Object> seller,
            String title,
            String description,
            double price,
            String listingType,
            String category,
            int semester,
            String department,
            List<String> imageUrls) {
        Map<String, Object> l = new LinkedHashMap<>();
        l.put("id", nextListingId++);
        l.put("title", title);
        l.put("description", description);
        l.put("price", price == Math.floor(price) ? (long) price : price);
        l.put("listingType", listingType);
        l.put("category", category);
        l.put("semester", semester);
        l.put("department", department);
        l.put("imageUrls", new ArrayList<>(imageUrls));
        l.put("sellerId", seller.get("id"));
        l.put("sellerName", seller.get("name"));
        l.put("sellerPhone", seller.get("phone"));
        l.put("status", "AVAILABLE");
        l.put("createdAt", Instant.now().toString());
        listings.add(l);
        return l;
    }

    private void save() {
        try {
            if (dbPath.getParent() != null) Files.createDirectories(dbPath.getParent());
            Map<String, Object> root = new LinkedHashMap<>();
            root.put("nextUserId", nextUserId);
            root.put("nextListingId", nextListingId);
            root.put("users", users);
            root.put("listings", listings);
            Path tmp = dbPath.resolveSibling(dbPath.getFileName() + ".tmp");
            Files.writeString(tmp, JsonUtil.stringify(root), StandardCharsets.UTF_8);
            try {
                Files.move(tmp, dbPath, StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
            } catch (IOException atomicUnsupported) {
                Files.move(tmp, dbPath, StandardCopyOption.REPLACE_EXISTING);
            }
        } catch (IOException e) {
            throw new IllegalStateException("Failed to persist database", e);
        }
    }

    public static Map<String, Object> publicUser(Map<String, Object> u) {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("id", u.get("id"));
        out.put("name", u.get("name"));
        out.put("email", u.get("email"));
        out.put("department", u.get("department"));
        out.put("semester", u.get("semester"));
        out.put("phone", u.get("phone"));
        out.put("bio", u.getOrDefault("bio", ""));
        out.put("avatarUrl", u.getOrDefault("avatarUrl", ""));
        out.put("createdAt", u.getOrDefault("createdAt", ""));
        return out;
    }

    public static Map<String, Object> publicSellerProfile(Map<String, Object> u) {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("id", u.get("id"));
        out.put("name", u.get("name"));
        out.put("department", u.get("department"));
        out.put("semester", u.get("semester"));
        out.put("phone", u.get("phone"));
        out.put("bio", u.getOrDefault("bio", ""));
        out.put("avatarUrl", u.getOrDefault("avatarUrl", ""));
        out.put("createdAt", u.getOrDefault("createdAt", ""));
        return out;
    }

    public synchronized Map<String, Object> findUserByEmail(String email) {
        String norm = email.toLowerCase(Locale.ROOT);
        for (Map<String, Object> u : users) {
            if (norm.equals(u.get("email"))) return u;
        }
        return null;
    }

    public synchronized Map<String, Object> findUserById(long id) {
        for (Map<String, Object> u : users) {
            if (u.get("id") instanceof Number n && n.longValue() == id) return u;
        }
        return null;
    }

    public synchronized Map<String, Object> registerUser(
            String name, String email, String password, String department, int semester, String phone) {
        if (findUserByEmail(email) != null) return null;
        Map<String, Object> u = createUserInternal(name, email, password, department, semester, phone, "", "");
        save();
        return u;
    }

    public synchronized Map<String, Object> updateUserProfile(
            long userId, String name, String department, Integer semester, String phone, String bio, String avatarUrl) {
        Map<String, Object> u = findUserById(userId);
        if (u == null) return null;
        if (name != null) u.put("name", name);
        if (department != null) u.put("department", department);
        if (semester != null) u.put("semester", semester);
        if (phone != null) u.put("phone", phone.replaceAll("\\D", ""));
        if (bio != null) u.put("bio", bio);
        if (avatarUrl != null) u.put("avatarUrl", avatarUrl);

        // Keep seller metadata on existing listings synchronized with profile edits.
        for (Map<String, Object> l : listings) {
            if (l.get("sellerId") instanceof Number sid && sid.longValue() == userId) {
                l.put("sellerName", u.get("name"));
                l.put("sellerPhone", u.get("phone"));
            }
        }
        save();
        return publicUser(u);
    }

    public synchronized List<Map<String, Object>> queryListings(
            String department, String semester, String category, Long sellerId) {
        List<Map<String, Object>> out = new ArrayList<>();
        for (int i = listings.size() - 1; i >= 0; i--) {
            Map<String, Object> l = listings.get(i);
            if (department != null && !department.isBlank() && !department.equals(l.get("department"))) continue;
            if (category != null && !category.isBlank() && !category.equals(l.get("category"))) continue;
            if (semester != null && !semester.isBlank()) {
                int targetSem = Integer.parseInt(semester.trim());
                int itemSem = ((Number) l.get("semester")).intValue();
                if (targetSem != itemSem) continue;
            }
            if (sellerId != null) {
                long itemSeller = ((Number) l.get("sellerId")).longValue();
                if (sellerId != itemSeller) continue;
            }
            out.add(new LinkedHashMap<>(l));
        }
        return out;
    }

    public synchronized Map<String, Object> createListing(
            Map<String, Object> seller,
            String title,
            String description,
            double price,
            String listingType,
            String category,
            int semester,
            String department,
            List<String> imageUrls) {
        Map<String, Object> l = createListingInternal(
                seller, title, description, price, listingType, category, semester, department, imageUrls);
        save();
        return new LinkedHashMap<>(l);
    }

    public synchronized Map<String, Object> updateListingStatus(long listingId, long userId, String status) {
        for (Map<String, Object> l : listings) {
            if (((Number) l.get("id")).longValue() == listingId) {
                if (((Number) l.get("sellerId")).longValue() != userId) {
                    throw new SecurityException("Not listing owner");
                }
                l.put("status", status);
                save();
                return new LinkedHashMap<>(l);
            }
        }
        return null;
    }

    public synchronized boolean deleteListing(long listingId, long userId) {
        Iterator<Map<String, Object>> it = listings.iterator();
        while (it.hasNext()) {
            Map<String, Object> l = it.next();
            if (((Number) l.get("id")).longValue() == listingId) {
                if (((Number) l.get("sellerId")).longValue() != userId) {
                    throw new SecurityException("Not listing owner");
                }
                it.remove();
                save();
                return true;
            }
        }
        return false;
    }
}
