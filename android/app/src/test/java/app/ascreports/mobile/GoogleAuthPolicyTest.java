package app.ascreports.mobile;
import org.junit.Test;
import static org.junit.Assert.*;
public class GoogleAuthPolicyTest {
    @Test public void acceptsOnlyPublicGoogleOAuthClientIdentifiers() {
        assertTrue(GoogleAuthPolicy.validClientId("1234567890-client_id.apps.googleusercontent.com"));
        for (String value:new String[]{"", "secret-value", "https://evil.example", "123-client.apps.googleusercontent.com.evil.example"})
            assertFalse(GoogleAuthPolicy.validClientId(value));
    }
    @Test public void eachSignInAttemptHasItsOwnUrlSafeNonce() {
        String first=GoogleAuthPolicy.nonce(),second=GoogleAuthPolicy.nonce();
        assertTrue(first.matches("[A-Za-z0-9_-]{43}")); assertNotEquals(first,second);
    }
}
