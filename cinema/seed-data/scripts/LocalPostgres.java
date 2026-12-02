import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import java.io.File;
import java.util.concurrent.CountDownLatch;

/** Local PostgreSQL host for the bundled SQL dumps; separate from fixture-only test profiles. */
class LocalPostgres {
    public static void main(String[] args) throws Exception {
        if (args.length != 2) throw new IllegalArgumentException("Usage: LocalPostgres.java DATA_DIR PORT");
        File directory = new File(args[0]).getCanonicalFile();
        directory.mkdirs();
        EmbeddedPostgres pg = EmbeddedPostgres.builder()
            .setDataDirectory(directory).setCleanDataDirectory(false)
            .setPort(Integer.parseInt(args[1])).start();
        Runtime.getRuntime().addShutdownHook(new Thread(() -> {
            try { pg.close(); } catch (Exception ignored) {}
        }));
        System.out.println("Local cinema PostgreSQL ready on port " + pg.getPort());
        new CountDownLatch(1).await();
    }
}
