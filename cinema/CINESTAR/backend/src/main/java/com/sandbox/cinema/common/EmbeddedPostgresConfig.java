package com.sandbox.cinema.common;

import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import java.io.File;
import java.io.IOException;
import javax.sql.DataSource;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;

/**
 * Profile "embedded": starts real PostgreSQL binaries in-process so the sandbox (and the tests)
 * run without Docker or a pre-installed server. Not used with the default profile.
 */
@Configuration
@Profile("embedded")
public class EmbeddedPostgresConfig {

    @Bean(destroyMethod = "close")
    EmbeddedPostgres embeddedPostgres(@Value("${app.embedded.data-dir:}") String dataDir,
                                      @Value("${app.embedded.port:0}") int port) throws IOException {
        EmbeddedPostgres.Builder b = EmbeddedPostgres.builder();
        if (port > 0) b.setPort(port);
        if (!dataDir.isBlank()) {
            File dir = new File(dataDir);
            dir.mkdirs();
            b.setDataDirectory(dir).setCleanDataDirectory(false);
        }
        return b.start();
    }

    @Bean
    DataSource dataSource(EmbeddedPostgres pg) {
        return pg.getPostgresDatabase();
    }
}
