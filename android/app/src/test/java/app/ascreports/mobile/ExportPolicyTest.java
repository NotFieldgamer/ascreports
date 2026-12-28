package app.ascreports.mobile;
import org.junit.Test;
import static org.junit.Assert.*;
public class ExportPolicyTest {
    @Test public void fileNamesCannotEscapeTheChosenFolder() {
        assertEquals(".._.._private_report.pdf", ExportPolicy.fileName("../../private\nreport.pdf"));
        assertEquals("Ascreports-export", ExportPolicy.fileName(".."));
        assertTrue(ExportPolicy.fileName("a".repeat(200) + ".pdf").endsWith(".pdf"));
    }
    @Test public void acceptsGeneratedReportTypesAndRejectsExecutables() {
        assertEquals("text/csv", ExportPolicy.mimeType("text/csv;charset=utf-8"));
        assertThrows(IllegalArgumentException.class, () -> ExportPolicy.mimeType("application/vnd.android.package-archive"));
    }
    @Test public void rejectsOutOfOrderAndOversizedTransfers() {
        ExportPolicy.chunk(10, 20, 10, 1, 1);
        assertThrows(IllegalArgumentException.class, () -> ExportPolicy.chunk(10, 20, 11, 1, 1));
        assertThrows(IllegalArgumentException.class, () -> ExportPolicy.chunk(10, 20, 10, 0, 1));
        assertThrows(IllegalArgumentException.class, () -> ExportPolicy.size(ExportPolicy.MAX_BYTES + 1));
        assertThrows(IllegalArgumentException.class, () -> ExportPolicy.chunk(0, ExportPolicy.MAX_BYTES, ExportPolicy.MAX_CHUNK + 1, 0, 0));
    }
}
