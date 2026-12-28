package app.ascreports.mobile;

import java.util.Set;
import java.util.HashSet;
import java.util.Arrays;

/** Validation independent of Android, shared by every file export. */
final class ExportPolicy {
    static final long MAX_BYTES = 128L * 1024 * 1024;
    static final int MAX_CHUNK = 128 * 1024;
    private static final Set<String> TYPES = new HashSet<>(Arrays.asList("application/pdf", "application/json", "application/zip",
            "text/csv", "text/html", "text/plain", "image/png", "image/jpeg", "image/webp", "image/svg+xml"));
    static String fileName(String name) {
        String safe = name == null ? "" : name.replaceAll("[\\\\/\\p{Cntrl}]", "_").trim();
        if (safe.isEmpty() || safe.equals(".") || safe.equals("..")) safe = "Ascreports-export";
        return safe.length() > 160 ? safe.substring(0, 120) + safe.substring(safe.length() - 40) : safe;
    }
    static String mimeType(String type) {
        String mime = type == null ? "" : type.split(";", 2)[0].trim().toLowerCase(java.util.Locale.ROOT);
        if (!TYPES.contains(mime)) throw new IllegalArgumentException("This file type cannot be exported.");
        return mime;
    }
    static void size(long size) {
        if (size < 0 || size > MAX_BYTES) throw new IllegalArgumentException("Keep each export under 128 MB.");
    }
    static void chunk(long written, long expected, int length, int sequence, int nextSequence) {
        if (length < 1 || length > MAX_CHUNK || sequence != nextSequence || written + length > expected)
            throw new IllegalArgumentException("The file transfer was interrupted. Please export again.");
    }
}
