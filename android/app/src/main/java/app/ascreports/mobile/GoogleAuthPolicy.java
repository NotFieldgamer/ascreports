package app.ascreports.mobile;

import java.security.SecureRandom;
import java.util.Base64;

final class GoogleAuthPolicy {
    static boolean validClientId(String value) {
        return value!=null && value.matches("[0-9]{3,32}-[A-Za-z0-9_-]{3,256}\\.apps\\.googleusercontent\\.com");
    }
    static String nonce() {
        byte[] bytes=new byte[32]; new SecureRandom().nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
