package com.sandbox.cinema.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationEnvironmentPreparedEvent;
import org.springframework.context.ApplicationListener;
import org.springframework.core.env.ConfigurableEnvironment;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.Reader;
import java.lang.reflect.Method;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Automatically creates the target PostgreSQL database (if missing) and imports
 * the bundled SQL dump from {@code seed-data/sql/<dumpFile>} on first run when
 * the database is empty. Runs before DataSource and Flyway initialize.
 */
public class SqlDumpAutoImporter implements ApplicationListener<ApplicationEnvironmentPreparedEvent> {
    private static final Logger log = LoggerFactory.getLogger(SqlDumpAutoImporter.class);
    private static final Pattern PG_URL_PATTERN =
            Pattern.compile("^jdbc:postgresql://([^/?]+)/([^/?]+)(.*)$");
    private static final Pattern COPY_STDIN_PATTERN =
            Pattern.compile("(?is)^COPY\\s+.+\\s+FROM\\s+stdin\\s*;?$");

    private final String dumpFileName;

    public SqlDumpAutoImporter(String dumpFileName) {
        this.dumpFileName = dumpFileName;
    }

    @Override
    public void onApplicationEvent(ApplicationEnvironmentPreparedEvent event) {
        ConfigurableEnvironment env = event.getEnvironment();
        boolean enabled = env.getProperty("app.auto-import-sql", Boolean.class, true);
        if (!enabled) {
            return;
        }

        String url = env.getProperty("spring.datasource.url", "");
        String username = env.getProperty("spring.datasource.username", "postgres");
        String password = env.getProperty("spring.datasource.password", "");

        Matcher m = PG_URL_PATTERN.matcher(url);
        if (!m.matches()) {
            return;
        }

        String hostPort = m.group(1);
        String dbName = m.group(2);
        String params = m.group(3);
        String adminUrl = "jdbc:postgresql://" + hostPort + "/postgres" + params;

        try {
            ensureDatabaseExists(adminUrl, dbName, username, password);
            if (isDatabasePopulated(url, username, password)) {
                log.info("[SqlDumpAutoImporter] Database '{}' already has data. Skipping SQL dump import.", dbName);
                return;
            }

            Path dumpPath = locateDumpFile(dumpFileName);
            if (dumpPath == null) {
                log.warn("[SqlDumpAutoImporter] Dump file 'seed-data/sql/{}' not found. Falling back to Flyway + DemoSeeder.", dumpFileName);
                return;
            }

            long start = System.currentTimeMillis();
            log.info("[SqlDumpAutoImporter] Importing '{}' into empty database '{}'...", dumpPath.toAbsolutePath(), dbName);
            importSqlDump(url, username, password, dumpPath);
            log.info("[SqlDumpAutoImporter] Imported '{}' into '{}' in {} ms.", dumpFileName, dbName, System.currentTimeMillis() - start);
        } catch (Exception ex) {
            log.error("[SqlDumpAutoImporter] Auto-import failed for '{}': {}", dbName, ex.getMessage(), ex);
        }
    }

    private void ensureDatabaseExists(String adminUrl, String dbName, String username, String password) throws SQLException {
        try (Connection conn = DriverManager.getConnection(adminUrl, username, password);
             PreparedStatement ps = conn.prepareStatement("SELECT 1 FROM pg_database WHERE datname = ?")) {
            ps.setString(1, dbName);
            try (ResultSet rs = ps.executeQuery()) {
                if (!rs.next()) {
                    String safeName = dbName.replace("\"", "\"\"");
                    log.info("[SqlDumpAutoImporter] Creating missing PostgreSQL database '{}'...", dbName);
                    try (Statement st = conn.createStatement()) {
                        st.execute("CREATE DATABASE \"" + safeName + "\"");
                    }
                }
            }
        }
    }

    private boolean isDatabasePopulated(String url, String username, String password) throws SQLException {
        try (Connection conn = DriverManager.getConnection(url, username, password);
             Statement st = conn.createStatement()) {
            try (ResultSet rs = st.executeQuery("SELECT to_regclass('public.movies')")) {
                if (!rs.next() || rs.getString(1) == null) {
                    return false;
                }
            }
            try (ResultSet rs = st.executeQuery("SELECT COUNT(*) FROM public.movies")) {
                return rs.next() && rs.getLong(1) > 0;
            }
        }
    }

    private Path locateDumpFile(String fileName) {
        Path cwd = Path.of("").toAbsolutePath().normalize();
        for (int depth = 0; depth <= 4 && cwd != null; depth++) {
            Path candidate = cwd.resolve("seed-data").resolve("sql").resolve(fileName);
            if (Files.isRegularFile(candidate)) {
                return candidate;
            }
            cwd = cwd.getParent();
        }
        return null;
    }

    private void importSqlDump(String url, String username, String password, Path dumpPath) throws Exception {
        try (Connection conn = DriverManager.getConnection(url, username, password);
             BufferedReader reader = Files.newBufferedReader(dumpPath, StandardCharsets.UTF_8);
             Statement st = conn.createStatement()) {
            Class<?> baseConnClass = Class.forName("org.postgresql.core.BaseConnection");
            Class<?> copyMgrClass = Class.forName("org.postgresql.copy.CopyManager");
            Object copyManager = copyMgrClass.getConstructor(baseConnClass).newInstance(conn.unwrap(baseConnClass));
            Method copyInMethod = copyMgrClass.getMethod("copyIn", String.class, Reader.class);
            StringBuilder buf = new StringBuilder();
            boolean inSingleQuote = false;
            String dollarTag = null;

            String line;
            while ((line = reader.readLine()) != null) {
                if (!inSingleQuote && dollarTag == null) {
                    String trimmed = line.trim();
                    if (trimmed.isEmpty() || trimmed.startsWith("--") || trimmed.startsWith("\\")) {
                        continue;
                    }
                    if (buf.length() == 0 && COPY_STDIN_PATTERN.matcher(trimmed).matches()) {
                        String copySql = trimmed.endsWith(";")
                                ? trimmed.substring(0, trimmed.length() - 1)
                                : trimmed;
                        copyInMethod.invoke(copyManager, copySql, new CopySectionReader(reader));
                        continue;
                    }
                }

                for (int i = 0; i < line.length(); i++) {
                    char c = line.charAt(i);
                    if (dollarTag != null) {
                        if (line.startsWith(dollarTag, i)) {
                            buf.append(dollarTag);
                            i += dollarTag.length() - 1;
                            dollarTag = null;
                        } else {
                            buf.append(c);
                        }
                        continue;
                    }

                    if (inSingleQuote) {
                        buf.append(c);
                        if (c == '\'') {
                            if (i + 1 < line.length() && line.charAt(i + 1) == '\'') {
                                buf.append('\'');
                                i++;
                            } else {
                                inSingleQuote = false;
                            }
                        }
                        continue;
                    }

                    if (c == '-' && i + 1 < line.length() && line.charAt(i + 1) == '-') {
                        break;
                    }
                    if (c == '\'') {
                        inSingleQuote = true;
                        buf.append(c);
                        continue;
                    }
                    if (c == '$') {
                        String tag = extractDollarTag(line, i);
                        if (tag != null) {
                            dollarTag = tag;
                            buf.append(tag);
                            i += tag.length() - 1;
                            continue;
                        }
                    }
                    if (c == ';') {
                        String sql = buf.toString().trim();
                        buf.setLength(0);
                        if (!sql.isEmpty()) {
                            st.execute(sql);
                        }
                        continue;
                    }
                    buf.append(c);
                }
                if (buf.length() > 0) {
                    buf.append('\n');
                }
            }

            String remaining = buf.toString().trim();
            if (!remaining.isEmpty()) {
                st.execute(remaining);
            }
        }
    }

    private static String extractDollarTag(String line, int start) {
        int end = start + 1;
        while (end < line.length()) {
            char ch = line.charAt(end);
            if (ch == '$') {
                return line.substring(start, end + 1);
            }
            if (!(Character.isLetterOrDigit(ch) || ch == '_')) {
                return null;
            }
            end++;
        }
        return null;
    }

    private static final class CopySectionReader extends Reader {
        private final BufferedReader source;
        private String currentLine;
        private int pos;
        private boolean finished;

        private CopySectionReader(BufferedReader source) {
            this.source = source;
        }

        @Override
        public int read(char[] cbuf, int off, int len) throws IOException {
            if (finished) {
                return -1;
            }
            int written = 0;
            while (written < len) {
                if (currentLine == null || pos >= currentLine.length()) {
                    String next = source.readLine();
                    if (next == null || "\\.".equals(next)) {
                        finished = true;
                        return written == 0 ? -1 : written;
                    }
                    currentLine = next + "\n";
                    pos = 0;
                }
                int count = Math.min(len - written, currentLine.length() - pos);
                currentLine.getChars(pos, pos + count, cbuf, off + written);
                pos += count;
                written += count;
            }
            return written;
        }

        @Override
        public void close() {
            // Keep underlying BufferedReader open for subsequent SQL statements
        }
    }
}
