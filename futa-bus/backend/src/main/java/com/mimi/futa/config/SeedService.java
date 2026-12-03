package com.mimi.futa.config;

import com.mimi.futa.auth.AuthController;
import com.mimi.futa.common.U;
import com.mimi.futa.routing.RouteGeometryService;
import com.mimi.futa.trip.TripGenerator;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.SmartInitializingSingleton;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

/** Demo data. seedIfEmpty() is idempotent: it only runs on an empty database. Admin /reset wipes and reseeds. */
@Service
public class SeedService implements SmartInitializingSingleton {
  private static final Logger log = LoggerFactory.getLogger(SeedService.class);
  private static final String HCM = "TP. Hồ Chí Minh";
  private static final String AMEN_BED = "curtain,tv,charger,headphone,wifi,water,blanket,toilet,usb,pillow";
  private static final String AMEN_SEAT = "curtain,charger,wifi,water,usb";
  private static final String AMEN_LIMO9 = "curtain,charger,wifi,water,usb,pillow";
  private static final String[] TABLES = {
      "webhook_delivery", "webhook_endpoint", "review", "ticket", "payment", "booking", "seat", "trip", "route_stop", "route",
      "bus", "bus_type", "station", "promotion", "user_voucher", "loyalty_txn", "notification", "saved_passenger", "recent_search",
      "recent_address", "auth_session", "app_user", "setting"};

  private record St(String id, String name, String kind, String address, String ward, String district, String city,
                     double lat, double lng, String phone) {}

  private record Rt(String id, String from, String to, double km, int minutes, int base, boolean transfer, Integer rank,
                    double rating, int reviews, String types, String schedule, String fromStops, String toStops) {}

  private final JdbcTemplate jdbc;
  private final TransactionTemplate tx;
  private final TripGenerator generator;
  private final RouteGeometryService geometry;

  public SeedService(JdbcTemplate jdbc, TransactionTemplate tx, TripGenerator generator, RouteGeometryService geometry) {
    this.jdbc = jdbc;
    this.tx = tx;
    this.generator = generator;
    this.geometry = geometry;
  }

  @Override
  public void afterSingletonsInstantiated() {
    try {
      seedIfEmpty();
      generator.ensureHorizon();
      generator.seedContestOccupancy();
      generator.backfillOperators();
    } catch (Exception e) {
      log.error("Seeding failed", e);
    }
    Thread t = new Thread(geometry::refreshFallbacks, "osrm-refresh");
    t.setDaemon(true);
    t.start();
  }

  public synchronized boolean seedIfEmpty() {
    Integer n = jdbc.queryForObject("select count(*) from app_user", Integer.class);
    if (n != null && n > 0) {
      log.info("Seed skipped: database already has data");
      return false;
    }
    long t0 = System.currentTimeMillis();
    Map<String, double[]> geo = new LinkedHashMap<>();
    // OSRM first (cached per route in route_geometry), outside the big transaction.
    for (Rt r : ROUTES) {
      String fromMain = firstStop(r.fromStops());
      String toMain = firstStop(r.toStops());
      RouteGeometryService.Geo g = geometry.cached(r.id());
      if (g == null) {
        St a = station(fromMain);
        St b = station(toMain);
        g = geometry.compute(r.id(), new double[] {a.lat(), a.lng()}, new double[] {b.lat(), b.lng()});
        if ("OSRM".equals(g.source())) sleep(1100);
      }
      int minutes = (int) (Math.ceil(g.durationSeconds() * 1.8 / 60.0 / 5.0) * 5);
      geo.put(r.id(), new double[] {Math.round(g.distanceKm() * 10) / 10.0, minutes});
    }
    tx.executeWithoutResult(s -> {
      insertUsers();
      insertCatalog(geo);
      insertPromotions();
      jdbc.update("insert into setting(setting_key,setting_value) values('transfer_fee','60000')");
      jdbc.update("insert into setting(setting_key,setting_value) values('hotline','1900 6067')");
      jdbc.update("insert into setting(setting_key,setting_value) values('company','Phương Trang - FUTA Bus Lines (Demo Sandbox)')");
      generator.ensureHorizon();
      insertSamples();
    });
    log.info("Seed finished in {} ms", System.currentTimeMillis() - t0);
    return true;
  }

  public synchronized void reset() {
    tx.executeWithoutResult(s -> {
      for (String t : TABLES) jdbc.update("delete from " + t);
    });
    seedIfEmpty();
  }

  private static void sleep(long ms) {
    try {
      Thread.sleep(ms);
    } catch (InterruptedException e) {
      Thread.currentThread().interrupt();
    }
  }

  // ------------------------------------------------------------------ users

  private void insertUsers() {
    Instant now = U.now();
    String admin = AuthController.hash("admin123");
    String staff = AuthController.hash("staff123");
    String driver = AuthController.hash("driver123");
    String user = AuthController.hash("user123");
    String sql = "insert into app_user(id,name,phone,email,password_hash,role,tier,points,lifetime_points,station_id,is_active,created_at) values(?,?,?,?,?,?,?,?,?,?,true,?)";
    jdbc.update(sql, "u-admin", "Quản trị viên FUTA", "0900000001", "admin@futa.example", admin, "ADMIN", "MEMBER", 0, 0, null, U.ts(now));
    String[][] staffRows = {{"u-staff-1", "Phạm Thị Lan", "0900000101", "st-sg-mien-dong"},
        {"u-staff-2", "Võ Văn Hải", "0900000102", "st-dl-da-lat"}, {"u-staff-3", "Đặng Thu Hương", "0900000103", "st-ct-can-tho"}};
    for (String[] r : staffRows) jdbc.update(sql, r[0], r[1], r[2], null, staff, "STAFF", "MEMBER", 0, 0, r[3], U.ts(now));
    String[] drivers = {"Nguyễn Văn Tài", "Trần Minh Đức", "Lê Quang Huy", "Phạm Hồng Sơn", "Hoàng Văn Nam", "Bùi Thanh Tùng"};
    for (int i = 0; i < drivers.length; i++) {
      jdbc.update(sql, "u-driver-" + (i + 1), drivers[i], "090000020" + (i + 1), null, driver, "DRIVER", "MEMBER", 0, 0, null, U.ts(now));
    }
    jdbc.update(sql, "u-cus-1", "Nguyễn Minh Anh", "0900000301", "minhanh@example.com", user, "CUSTOMER", "GOLD", 6000, 6000, null, U.ts(now.minus(120, ChronoUnit.DAYS)));
    jdbc.update(sql, "u-cus-2", "Trần Quốc Bảo", "0900000302", "quocbao@example.com", user, "CUSTOMER", "MEMBER", 0, 0, null, U.ts(now.minus(90, ChronoUnit.DAYS)));
    jdbc.update(sql, "u-cus-3", "Lê Thu Hà", "0900000303", "thuha@example.com", user, "CUSTOMER", "MEMBER", 0, 0, null, U.ts(now.minus(2, ChronoUnit.DAYS)));
  }

  // ------------------------------------------------------------------ catalog

  private static final List<St> STATIONS = List.of(
      new St("st-sg-mien-dong", "Bến xe Miền Đông mới", "BUS_STATION", "501 Hoàng Hữu Nam", "Long Bình", "TP. Thủ Đức", HCM, 10.8787, 106.8148, "028 3829 4056"),
      new St("st-sg-mien-tay", "Bến xe Miền Tây", "BUS_STATION", "395 Kinh Dương Vương", "An Lạc", "Bình Tân", HCM, 10.7413, 106.6350, "028 3877 5008"),
      new St("st-sg-an-suong", "Bến xe An Sương", "BUS_STATION", "Quốc lộ 22, Ấp Đông", "Bà Điểm", "Hóc Môn", HCM, 10.8420, 106.6075, "028 3883 7090"),
      new St("st-sg-thu-duc", "Văn phòng FUTA Thủ Đức", "OFFICE", "Xa lộ Hà Nội, KP1", "Linh Trung", "TP. Thủ Đức", HCM, 10.8530, 106.7720, "1900 6067"),
      new St("st-sg-de-tham", "Văn phòng FUTA Đề Thám", "OFFICE", "272 Đề Thám", "Cầu Ông Lãnh", "Quận 1", HCM, 10.7680, 106.6940, "1900 6067"),
      new St("st-sg-tan-son-nhat", "Trạm trung chuyển Sân bay Tân Sơn Nhất", "TRANSFER", "Đường Trường Sơn", "Phường 2", "Tân Bình", HCM, 10.8185, 106.6588, "1900 6067"),
      new St("st-sg-trung-chuyen-q1", "Trạm trung chuyển Quận 1", "TRANSFER", "Công viên 23/9, Phạm Ngũ Lão", "Phạm Ngũ Lão", "Quận 1", HCM, 10.7690, 106.6930, "1900 6067"),
      new St("st-hn-my-dinh", "Bến xe Mỹ Đình", "BUS_STATION", "20 Phạm Hùng", "Mỹ Đình 2", "Nam Từ Liêm", "Hà Nội", 21.0286, 105.7783, "024 3768 5549"),
      new St("st-hn-giap-bat", "Bến xe Giáp Bát", "BUS_STATION", "6 Giải Phóng", "Giáp Bát", "Hoàng Mai", "Hà Nội", 20.9806, 105.8412, "024 3864 1467"),
      new St("st-hn-gia-lam", "Bến xe Gia Lâm", "BUS_STATION", "9 Ngô Gia Khảm", "Gia Thụy", "Long Biên", "Hà Nội", 21.0485, 105.8765, "024 3827 1569"),
      new St("st-hn-nuoc-ngam", "Bến xe Nước Ngầm", "BUS_STATION", "Km 8 Giải Phóng", "Hoàng Liệt", "Hoàng Mai", "Hà Nội", 20.9560, 105.8450, "024 3861 2345"),
      new St("st-hp-niem-nghia", "Bến xe Niệm Nghĩa", "BUS_STATION", "Tôn Đức Thắng", "Nghĩa Xá", "Lê Chân", "Hải Phòng", 20.8330, 106.6830, "0225 3745 612"),
      new St("st-hp-trung-tam", "Văn phòng FUTA Hải Phòng", "OFFICE", "12 Lạch Tray", "Lạch Tray", "Ngô Quyền", "Hải Phòng", 20.8467, 106.7046, "1900 6067"),
      new St("st-hue-phia-nam", "Bến xe phía Nam Huế", "BUS_STATION", "97 An Dương Vương", "An Đông", "TP. Huế", "Huế", 16.4290, 107.5560, "0234 3830 517"),
      new St("st-hue-trung-tam", "Văn phòng FUTA Huế", "OFFICE", "58 Hà Nội", "Vĩnh Ninh", "TP. Huế", "Huế", 16.4637, 107.5909, "1900 6067"),
      new St("st-dn-da-nang", "Bến xe Trung tâm Đà Nẵng", "BUS_STATION", "Tôn Đức Thắng", "Hòa Khánh Nam", "Liên Chiểu", "Đà Nẵng", 16.0820, 108.1550, "0236 3821 265"),
      new St("st-dn-trung-tam", "Văn phòng FUTA Đà Nẵng", "OFFICE", "80 Hàm Nghi", "Thạch Thang", "Hải Châu", "Đà Nẵng", 16.0620, 108.2150, "1900 6067"),
      new St("st-ha-hoi-an", "Bến xe Hội An", "BUS_STATION", "74 Hùng Vương", "Cẩm Phô", "TP. Hội An", "Hội An", 15.8780, 108.3330, "0235 3861 238"),
      new St("st-dl-da-lat", "Bến xe liên tỉnh Đà Lạt", "BUS_STATION", "1 Tô Hiến Thành", "Phường 3", "TP. Đà Lạt", "Đà Lạt", 11.9040, 108.4380, "0263 3834 969"),
      new St("st-dl-trung-tam", "Văn phòng FUTA Đà Lạt", "OFFICE", "3 Hoàng Văn Thụ", "Phường 4", "TP. Đà Lạt", "Đà Lạt", 11.9430, 108.4390, "1900 6067"),
      new St("st-nt-nha-trang", "Bến xe phía Nam Nha Trang", "BUS_STATION", "Km 4 Quốc lộ 1A", "Vĩnh Trung", "TP. Nha Trang", "Nha Trang", 12.2470, 109.1920, "0258 3822 192"),
      new St("st-nt-trung-tam", "Văn phòng FUTA Nha Trang", "OFFICE", "96 Trần Phú", "Lộc Thọ", "TP. Nha Trang", "Nha Trang", 12.2450, 109.1980, "1900 6067"),
      new St("st-ct-can-tho", "Bến xe Trung tâm Cần Thơ", "BUS_STATION", "Quốc lộ 1A, Hưng Thạnh", "Hưng Thạnh", "Cái Răng", "Cần Thơ", 10.0120, 105.7380, "0292 3841 214"),
      new St("st-ct-ninh-kieu", "Văn phòng FUTA Ninh Kiều", "OFFICE", "33 Nguyễn Trãi", "Tân An", "Ninh Kiều", "Cần Thơ", 10.0340, 105.7880, "1900 6067"),
      new St("st-vt-vung-tau", "Bến xe Vũng Tàu", "BUS_STATION", "192 Nam Kỳ Khởi Nghĩa", "Phường 3", "TP. Vũng Tàu", "Vũng Tàu", 10.3780, 107.1030, "0254 3852 468"),
      new St("st-vt-bai-sau", "Văn phòng FUTA Bãi Sau", "OFFICE", "45 Thùy Vân", "Thắng Tam", "TP. Vũng Tàu", "Vũng Tàu", 10.3400, 107.0850, "1900 6067"),
      new St("st-bmt-buon-ma-thuot", "Bến xe phía Nam Buôn Ma Thuột", "BUS_STATION", "71 Nguyễn Chí Thanh", "Tân Lợi", "TP. Buôn Ma Thuột", "Buôn Ma Thuột", 12.6560, 108.0390, "0262 3852 054"),
      new St("st-sp-sa-pa", "Bến xe Sa Pa", "BUS_STATION", "Đường Ngũ Chỉ Sơn", "Sa Pa", "TX. Sa Pa", "Sa Pa", 22.3350, 103.8420, "0214 3871 975"),
      new St("st-qn-quy-nhon", "Bến xe Quy Nhơn", "BUS_STATION", "1 Tây Sơn", "Nhơn Bình", "TP. Quy Nhơn", "Quy Nhơn", 13.7580, 109.2150, "0256 3846 246"),
      new St("st-qn-trung-tam", "Văn phòng FUTA Quy Nhơn", "OFFICE", "32 Tôn Đức Thắng", "Lê Hồng Phong", "TP. Quy Nhơn", "Quy Nhơn", 13.7766, 109.2230, "1900 6067"),
      new St("st-pt-phan-thiet", "Bến xe Phan Thiết", "BUS_STATION", "Quốc lộ 1A, Phú Hài", "Phú Hài", "TP. Phan Thiết", "Phan Thiết", 10.9370, 108.1040, "0252 3825 289"),
      new St("st-pt-trung-tam", "Văn phòng FUTA Phan Thiết", "OFFICE", "17 Trần Hưng Đạo", "Đức Thắng", "TP. Phan Thiết", "Phan Thiết", 10.9290, 108.1020, "1900 6067"),
      new St("st-rg-rach-gia", "Bến xe Rạch Giá", "BUS_STATION", "Nguyễn Bỉnh Khiêm", "Vĩnh Thanh", "TP. Rạch Giá", "Rạch Giá", 10.0120, 105.0850, "0297 3862 140"),
      new St("st-cm-ca-mau", "Bến xe Cà Mau", "BUS_STATION", "Quốc lộ 1A, Lý Thường Kiệt", "Phường 6", "TP. Cà Mau", "Cà Mau", 9.1850, 105.1600, "0290 3831 417"),
      new St("st-tn-tay-ninh", "Bến xe Tây Ninh", "BUS_STATION", "Đường 30/4", "Phường 1", "TP. Tây Ninh", "Tây Ninh", 11.3100, 106.1000, "0276 3822 391"),
      new St("st-bt-ben-tre", "Bến xe Bến Tre", "BUS_STATION", "Quốc lộ 60, Phú Khương", "Phú Khương", "TP. Bến Tre", "Bến Tre", 10.2400, 106.3750, "0275 3822 560"));

  private static final String EAST = "st-sg-mien-dong,st-sg-thu-duc,st-sg-de-tham";
  private static final String WEST = "st-sg-mien-tay,st-sg-an-suong,st-sg-de-tham";

  private static final List<String> PUBLIC_ROUTES = List.of(
      "rt-sg-dalat", "rt-sg-cantho", "rt-sg-nhatrang", "rt-sg-danang", "rt-sg-buonmathuot",
      "rt-sg-quynhon", "rt-sg-rachgia", "rt-sg-camau", "rt-sg-tayninh");

  private static final List<Rt> ROUTES = List.of(
      new Rt("rt-sg-dalat", HCM, "Đà Lạt", 308, 420, 290000, true, 1, 4.6, 128, "bt-sleeper-40,bt-limousine-34", "06:00,08:30,13:00,17:30,21:00,22:30", EAST, "st-dl-da-lat,st-dl-trung-tam"),
      new Rt("rt-sg-cantho", HCM, "Cần Thơ", 170, 190, 170000, true, 2, 4.5, 211, "bt-seat-45,bt-limousine-34", "05:30,07:00,09:00,11:30,14:00,16:30,19:00,21:30", WEST, "st-ct-can-tho,st-ct-ninh-kieu"),
      new Rt("rt-sg-nhatrang", HCM, "Nha Trang", 430, 560, 330000, true, 3, 4.5, 96, "bt-sleeper-40,bt-limousine-34", "07:00,10:00,19:00,20:30,21:30,22:30", EAST, "st-nt-nha-trang,st-nt-trung-tam"),
      new Rt("rt-sg-vungtau", HCM, "Vũng Tàu", 100, 130, 120000, true, 4, 4.4, 157, "bt-seat-45,bt-limousine-34", "05:30,07:30,09:30,12:00,14:30,16:30,18:30,20:00", EAST, "st-vt-vung-tau,st-vt-bai-sau"),
      new Rt("rt-sg-danang", HCM, "Đà Nẵng", 960, 1000, 650000, false, 5, 4.3, 74, "bt-sleeper-40", "07:30,13:00,17:00,19:00", EAST, "st-dn-da-nang,st-dn-trung-tam"),
      new Rt("rt-sg-buonmathuot", HCM, "Buôn Ma Thuột", 350, 400, 290000, false, 8, 4.4, 68, "bt-sleeper-40,bt-limousine-34", "06:30,12:30,19:30,21:30", EAST, "st-bmt-buon-ma-thuot"),
      new Rt("rt-sg-quynhon", HCM, "Quy Nhơn", 650, 720, 440000, false, null, 4.3, 41, "bt-sleeper-40", "16:00,18:30,20:00,21:30", EAST, "st-qn-quy-nhon,st-qn-trung-tam"),
      new Rt("rt-sg-phanthiet", HCM, "Phan Thiết", 200, 230, 150000, true, 6, 4.5, 102, "bt-seat-45,bt-limousine-34", "05:30,07:30,10:00,13:00,15:30,18:00", EAST, "st-pt-phan-thiet,st-pt-trung-tam"),
      new Rt("rt-sg-rachgia", HCM, "Rạch Giá", 250, 300, 200000, false, null, 4.4, 59, "bt-seat-45,bt-sleeper-40", "05:00,08:00,11:00,22:00", WEST, "st-rg-rach-gia"),
      new Rt("rt-sg-camau", HCM, "Cà Mau", 330, 390, 250000, false, null, 4.3, 47, "bt-sleeper-40,bt-seat-45", "06:00,09:00,20:30,22:00", WEST, "st-cm-ca-mau"),
      new Rt("rt-sg-tayninh", HCM, "Tây Ninh", 100, 135, 110000, false, 10, 4.2, 38, "bt-seat-45", "05:30,07:30,10:00,13:30,16:00,18:00", "st-sg-an-suong,st-sg-de-tham", "st-tn-tay-ninh"),
      new Rt("rt-sg-bentre", HCM, "Bến Tre", 90, 135, 100000, false, null, 4.2, 33, "bt-seat-45,bt-limousine-34", "06:00,08:00,11:00,14:00,16:30,18:30", WEST, "st-bt-ben-tre"),
      new Rt("rt-hn-haiphong", "Hà Nội", "Hải Phòng", 120, 130, 110000, false, 7, 4.5, 89, "bt-seat-45,bt-limousine-34", "05:30,07:30,09:30,12:00,15:00,17:30", "st-hn-gia-lam,st-hn-my-dinh,st-hn-giap-bat", "st-hp-niem-nghia,st-hp-trung-tam"),
      new Rt("rt-hn-sapa", "Hà Nội", "Sa Pa", 320, 400, 300000, true, 9, 4.6, 84, "bt-sleeper-40,bt-limousine-34", "06:00,08:00,21:00,22:00", "st-hn-my-dinh,st-hn-nuoc-ngam", "st-sp-sa-pa"),
      new Rt("rt-dn-hue", "Đà Nẵng", "Huế", 100, 130, 110000, false, null, 4.4, 52, "bt-seat-45,bt-limousine-34", "06:00,08:00,10:30,13:00,15:30,18:00", "st-dn-da-nang,st-dn-trung-tam", "st-hue-phia-nam,st-hue-trung-tam"),
      new Rt("rt-dn-hoian", "Đà Nẵng", "Hội An", 30, 50, 50000, false, null, 4.2, 29, "bt-seat-45", "06:00,07:30,09:00,11:00,14:00,16:00,17:30,19:00", "st-dn-da-nang,st-dn-trung-tam", "st-ha-hoi-an"),
      new Rt("rt-dalat-nhatrang", "Đà Lạt", "Nha Trang", 140, 210, 150000, false, null, 4.5, 45, "bt-limousine-34,bt-seat-45", "06:30,08:30,13:00,15:30", "st-dl-da-lat,st-dl-trung-tam", "st-nt-nha-trang,st-nt-trung-tam"),
      new Rt("rt-hn-danang", "Hà Nội", "Đà Nẵng", 770, 840, 520000, false, null, 4.3, 36, "bt-sleeper-40", "17:00,18:30,19:30,20:30", "st-hn-my-dinh,st-hn-giap-bat", "st-dn-da-nang,st-dn-trung-tam"));

  private static String firstStop(String csv) {
    return csv.split(",")[0];
  }

  private static St station(String id) {
    return STATIONS.stream().filter(s -> s.id().equals(id)).findFirst().orElseThrow();
  }

  private void insertCatalog(Map<String, double[]> geo) {
    for (St s : STATIONS) {
      jdbc.update("insert into station(id,name,kind,address,ward,district,city,latitude,longitude,phone,is_active,image_url) values(?,?,?,?,?,?,?,?,?,?,true,?)",
          s.id(), s.name(), s.kind(), s.address(), s.ward(), s.district(), s.city(), s.lat(), s.lng(), s.phone(), "/images/stations/" + s.id() + ".jpg");
    }
    String[][] types = {
        {"bt-sleeper-40", "Giường nằm 40 chỗ", "40", "2", AMEN_BED},
        {"bt-limousine-34", "Limousine giường nằm 34 phòng", "34", "2", AMEN_BED},
        {"bt-seat-45", "Ghế ngồi 45 chỗ", "45", "1", AMEN_SEAT},
        {"bt-limousine-9", "Limousine 9 chỗ (trung chuyển)", "9", "1", AMEN_LIMO9}};
    for (String[] t : types) {
      jdbc.update("insert into bus_type(id,name,seat_count,deck_count,amenities,image_url) values(?,?,?,?,?,?)",
          t[0], t[1], Integer.parseInt(t[2]), Integer.parseInt(t[3]), t[4], "/images/buses/" + t[0] + ".jpg");
    }
    // 24 buses: 10 sleeper, 6 limousine 34, 6 seat 45, 2 limousine 9.
    String[] busTypeIds = {"bt-sleeper-40", "bt-limousine-34", "bt-seat-45", "bt-limousine-9"};
    int[] counts = {10, 6, 6, 2};
    String[] plates = {"51B-123.45", "51B-234.56", "51B-345.67", "51B-456.78", "51B-567.89", "51B-678.90", "51B-789.01", "51B-890.12",
        "51B-901.23", "51B-012.34", "50F-111.22", "50F-222.33", "50F-333.44", "50F-444.55", "50F-555.66", "50F-666.77", "51F-777.88",
        "51F-888.99", "51F-999.00", "51F-101.10", "49B-121.21", "49B-232.32", "30F-343.43", "30F-454.54"};
    int k = 0;
    for (int t = 0; t < busTypeIds.length; t++) {
      for (int i = 0; i < counts[t]; i++) {
        String amen = switch (busTypeIds[t]) {
          case "bt-sleeper-40", "bt-limousine-34" -> AMEN_BED;
          case "bt-seat-45" -> AMEN_SEAT;
          default -> AMEN_LIMO9;
        };
        jdbc.update("insert into bus(id,plate,bus_type_id,amenities,is_active) values(?,?,?,?,true)",
            "bus-" + String.format("%02d", k + 1), plates[k], busTypeIds[t], amen);
        k++;
      }
    }
    for (Rt r : ROUTES) {
      double[] g = geo.get(r.id());
      jdbc.update("insert into route(id,origin_city,dest_city,distance_km,duration_minutes,base_price,supports_transfer,is_active,popular_rank,"
              + "rating_seed,review_count_seed,image_url,bus_types,schedule) values(?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
          r.id(), r.from(), r.to(), g[0], (int) g[1], r.base(), r.transfer(), PUBLIC_ROUTES.contains(r.id()), r.rank(), r.rating(), r.reviews(),
          "/images/routes/" + r.id() + ".jpg", r.types(), r.schedule());
      addStops(r.id(), r.fromStops());
      addStops(r.id(), r.toStops());
      if (r.transfer() && HCM.equals(r.from())) addTransferStops(r.id());
    }
  }

  /** Shuttle transfer stations are extra pickup/dropoff choices (with a fee) on routes that support transfer. */
  private void addTransferStops(String routeId) {
    String[] ids = {"st-sg-trung-chuyen-q1", "st-sg-tan-son-nhat"};
    for (int k = 0; k < ids.length; k++) {
      jdbc.update("insert into route_stop(id,route_id,station_id,kind,sort_order,offset_minutes) values(?,?,?,?,?,?)",
          routeId + "|" + ids[k] + "|P", routeId, ids[k], "PICKUP", 10 + k, -45 - 15 * k);
      jdbc.update("insert into route_stop(id,route_id,station_id,kind,sort_order,offset_minutes) values(?,?,?,?,?,?)",
          routeId + "|" + ids[k] + "|D", routeId, ids[k], "DROPOFF", 10 + k, 30 + 15 * k);
    }
  }

  /** Each stop station is both a pickup and a dropoff (routes run in both directions). */
  private void addStops(String routeId, String csv) {
    String[] ids = csv.split(",");
    for (int k = 0; k < ids.length; k++) {
      int pickOff = Math.min(-30 + 15 * k, 0);
      jdbc.update("insert into route_stop(id,route_id,station_id,kind,sort_order,offset_minutes) values(?,?,?,?,?,?)",
          routeId + "|" + ids[k] + "|P", routeId, ids[k], "PICKUP", k + 1, pickOff);
      jdbc.update("insert into route_stop(id,route_id,station_id,kind,sort_order,offset_minutes) values(?,?,?,?,?,?)",
          routeId + "|" + ids[k] + "|D", routeId, ids[k], "DROPOFF", k + 1, 20 * k);
    }
  }

  private void insertPromotions() {
    Instant now = U.now();
    Instant past = now.minus(30, ChronoUnit.DAYS);
    Instant future = now.plus(120, ChronoUnit.DAYS);
    String sql = "insert into promotion(code,label,description,kind,discount_value,max_discount,min_total,starts_at,ends_at,max_uses,used_count,"
        + "first_order_only,dest_city,bus_types,round_trip_only,min_tier,time_from,time_to,image_url,is_active) "
        + "values(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,true)";
    Object[][] rows = {
        {"FUTA10", "Giảm 10%", "Giảm 10% cho đơn từ 200.000đ, tối đa 100.000đ.", "PERCENT", 10, 100000, 200000, past, future, null, 0, false, null, null, false, null, null, null},
        {"GIAM50K", "Giảm 50.000đ", "Giảm 50.000đ cho đơn từ 500.000đ.", "AMOUNT", 50000, null, 500000, past, future, null, 0, false, null, null, false, null, null, null},
        {"NEWUSER", "Giảm 30% đơn đầu tiên", "Dành cho khách đặt vé lần đầu, giảm 30% tối đa 150.000đ.", "PERCENT", 30, 150000, null, past, future, null, 0, true, null, null, false, null, null, null},
        {"DALAT20", "Giảm 20% đi Đà Lạt", "Giảm 20% cho các chuyến đi Đà Lạt, tối đa 150.000đ.", "PERCENT", 20, 150000, null, past, future, null, 0, false, "Đà Lạt", null, false, null, null, null},
        {"SLEEPER15", "Giảm 15% xe giường nằm", "Giảm 15% cho xe giường nằm và limousine giường nằm, tối đa 100.000đ.", "PERCENT", 15, 100000, null, past, future, null, 0, false, null, "bt-sleeper-40,bt-limousine-34", false, null, null, null},
        {"ROUNDTRIP", "Giảm 12% vé khứ hồi", "Giảm 12% khi đặt vé khứ hồi, tối đa 120.000đ.", "PERCENT", 12, 120000, null, past, future, null, 0, false, null, null, true, null, null, null},
        {"GOLDONLY", "Ưu đãi hạng Vàng", "Giảm 10% dành riêng cho thành viên hạng Vàng trở lên.", "PERCENT", 10, 100000, null, past, future, null, 0, false, null, null, false, "GOLD", null, null},
        {"NIGHTBUS", "Giảm 8% chuyến đêm", "Giảm 8% cho chuyến khởi hành từ 18:00 đến 23:59.", "PERCENT", 8, 80000, null, past, future, null, 0, false, null, null, false, null, "18:00", "23:59"},
        {"TETFUTA", "Lì xì Tết 100.000đ", "Giảm 100.000đ dịp Tết, chưa đến ngày áp dụng.", "AMOUNT", 100000, null, null, now.plus(60, ChronoUnit.DAYS), now.plus(90, ChronoUnit.DAYS), null, 0, false, null, null, false, null, null, null},
        {"HE2026", "Hè 2026 giảm 20%", "Giảm 20% mùa hè, đã hết hạn.", "PERCENT", 20, 100000, null, now.minus(150, ChronoUnit.DAYS), now.minus(10, ChronoUnit.DAYS), null, 0, false, null, null, false, null, null, null},
        {"FLASH50", "Flash sale 50%", "Giảm 50% giờ vàng, đã hết lượt dùng.", "PERCENT", 50, 100000, null, past, future, 100, 100, false, null, null, false, null, null, null}};
    for (Object[] r : rows) {
      jdbc.update(sql, r[0], r[1], r[2], r[3], r[4], r[5], r[6], U.ts((Instant) r[7]), U.ts((Instant) r[8]), r[9], r[10], r[11], r[12], r[13], r[14], r[15], r[16], r[17],
          "/images/promos/" + r[0] + ".jpg");
    }
  }

  // ------------------------------------------------------------------ sample orders

  private Map<String, Object> routeRow(String id) {
    return jdbc.queryForMap("select * from route where id = ?", id);
  }

  private Map<String, Object> busFor(Map<String, Object> route, int idx) {
    String bt = U.csv(route.get("bus_types")).get(0);
    List<Map<String, Object>> pool = jdbc.queryForList("select * from bus where bus_type_id = ? order by id", bt);
    return pool.get(idx % pool.size());
  }

  private String histTrip(String id, String routeId, boolean reverse, int daysAgo, String hhmm, int driverIdx) {
    Map<String, Object> route = routeRow(routeId);
    Instant depart = LocalDate.now(U.VN).minusDays(daysAgo).atTime(java.time.LocalTime.parse(hhmm)).atZone(U.VN).toInstant();
    Map<String, Object> bus = busFor(route, daysAgo);
    String bt = U.s(bus.get("bus_type_id"));
    generator.createTrip(route, reverse, depart, bus, TripGenerator.priceFor(U.i(route.get("base_price")), bt, 8, 0), "u-driver-" + driverIdx, false, id);
    generator.flush();
    Instant arrive = depart.plusSeconds(U.i(route.get("duration_minutes")) * 60L);
    jdbc.update("update trip set status='ARRIVED', progress_percent=100, departed_at=?, arrived_at=? where id=?", U.ts(depart), U.ts(arrive), id);
    return id;
  }

  private String stopFor(String routeId, String city, String kind) {
    List<String> r = jdbc.queryForList("select rs.station_id from route_stop rs join station s on s.id = rs.station_id "
        + "where rs.route_id = ? and rs.kind = ? and s.city = ? order by rs.sort_order limit 1", String.class, routeId, kind, city);
    return r.isEmpty() ? null : r.get(0);
  }

  /** Inserts a finished sample booking directly (ticket, payment, seat status). Returns the booking code. */
  private String sample(String n, String userId, String name, String phone, String tripId, int seatCount, String status, String payStatus,
                        Instant createdAt, String promo, int discount, int refundPct, String[] paxNames) {
    Map<String, Object> trip = jdbc.queryForMap("select * from trip where id = ?", tripId);
    Map<String, Object> route = routeRow(U.s(trip.get("route_id")));
    boolean rev = U.b(trip.get("is_reverse"));
    List<Map<String, Object>> free = jdbc.queryForList("select code, price from seat where trip_id = ? and status = 'AVAILABLE' order by deck, seat_row, seat_col limit ?", tripId, seatCount + 6);
    List<Map<String, Object>> seats = new ArrayList<>(free.subList(Math.min(2, free.size() - seatCount), Math.min(2, free.size() - seatCount) + seatCount));
    int sub = seats.stream().mapToInt(s -> U.i(s.get("price"))).sum();
    int total = sub - discount;
    Random rnd = new Random(n.hashCode());
    String code = createdAt.atZone(U.VN).format(java.time.format.DateTimeFormatter.ofPattern("ddMMyy")) + "-"
        + (char) ('A' + rnd.nextInt(26)) + (char) ('A' + rnd.nextInt(26)) + (char) ('A' + rnd.nextInt(26)) + String.format("%04d", rnd.nextInt(10000));
    String id = "bk-sample-" + n;
    String payId = "pay-sample" + n;
    Instant expires = "PENDING_PAYMENT".equals(status) ? U.now().plus(7, ChronoUnit.DAYS) : null; // sample stays pending until someone pays or cancels
    int refund = refundPct > 0 ? total * refundPct / 100 : 0;
    jdbc.update("insert into booking(id,code,user_id,trip_id,status,payment_status,payment_id,subtotal,transfer_fee,discount,points_discount,insurance,total,"
            + "points_used,promo_code,pickup_station_id,dropoff_station_id,contact_name,contact_phone,contact_email,leg,refund_amount,refund_rate,channel,"
            + "created_at,expires_at,paid_at,cancelled_at,completed_at) values(?,?,?,?,?,?,?,?,0,?,0,0,?,0,?,?,?,?,?,?,'OUT',?,?,'ONLINE',?,?,?,?,?)",
        id, code, userId, tripId, status, payStatus, payId, sub, discount, total, promo,
        stopFor(U.s(route.get("id")), U.s(route.get(rev ? "dest_city" : "origin_city")), "PICKUP"),
        stopFor(U.s(route.get("id")), U.s(route.get(rev ? "origin_city" : "dest_city")), "DROPOFF"),
        name, phone, null, "CANCELLED".equals(status) ? refund : null, "CANCELLED".equals(status) ? refundPct / 100.0 : null,
        U.ts(createdAt), U.ts(expires), "PENDING_PAYMENT".equals(status) ? null : U.ts(createdAt.plusSeconds(120)),
        "CANCELLED".equals(status) ? U.ts(createdAt.plus(1, ChronoUnit.HOURS)) : null,
        "COMPLETED".equals(status) ? U.ts(U.inst(trip.get("arrive_at"))) : null);
    jdbc.update("insert into payment(id,booking_id,amount,status,method,created_at,expires_at,updated_at) values(?,?,?,?,'MOMO_SIM',?,?,?)",
        payId, id, total, "PENDING_PAYMENT".equals(status) ? "PENDING" : payStatus, U.ts(createdAt), U.ts(expires), U.ts(createdAt));
    for (int i = 0; i < seats.size(); i++) {
      String code1 = U.s(seats.get(i).get("code"));
      String pname = paxNames != null && i < paxNames.length ? paxNames[i] : name;
      jdbc.update("insert into ticket(id,booking_id,trip_id,seat_code,passenger_name,passenger_phone,qr_token,price,checked_in_at,boarded_at) values(?,?,?,?,?,?,?,?,?,?)",
          U.id("tk"), id, tripId, code1, pname, phone, "qr-sample" + n + "-" + code1, seats.get(i).get("price"),
          List.of("BOARDED", "COMPLETED").contains(status) ? U.ts(createdAt.plus(1, ChronoUnit.DAYS)) : null,
          List.of("BOARDED", "COMPLETED").contains(status) ? U.ts(createdAt.plus(1, ChronoUnit.DAYS)) : null);
      if (!"CANCELLED".equals(status)) {
        if ("PENDING_PAYMENT".equals(status)) {
          jdbc.update("update seat set status='HELD', booking_id=?, hold_expires_at=? where trip_id=? and code=?", id, U.ts(expires), tripId, code1);
        } else {
          jdbc.update("update seat set status='SOLD', booking_id=? where trip_id=? and code=?", id, tripId, code1);
        }
      }
    }
    return code;
  }

  private void insertSamples() {
    Instant now = U.now();
    // Past, finished trips and their completed orders (5 for customer 1, 4 for customer 2).
    String h1 = histTrip("tr-hist-01", "rt-sg-dalat", false, 45, "21:00", 1);
    String h2 = histTrip("tr-hist-02", "rt-sg-cantho", false, 30, "07:00", 2);
    String h3 = histTrip("tr-hist-03", "rt-sg-nhatrang", false, 21, "19:00", 3);
    String h4 = histTrip("tr-hist-04", "rt-sg-vungtau", false, 14, "09:30", 4);
    String h5 = histTrip("tr-hist-05", "rt-sg-dalat", true, 7, "13:00", 1);
    String h6 = histTrip("tr-hist-06", "rt-sg-phanthiet", false, 35, "10:00", 5);
    String h7 = histTrip("tr-hist-07", "rt-hn-haiphong", false, 20, "07:30", 6);
    String h8 = histTrip("tr-hist-08", "rt-dn-hue", false, 10, "08:00", 6);
    String h9 = histTrip("tr-hist-09", "rt-sg-cantho", true, 5, "16:30", 2);
    // Past seats are plain AVAILABLE rows; the sample() helper marks the ones it uses SOLD.
    String[] anh = {"Nguyễn Minh Anh", "Nguyễn Gia Hân"};
    String c1 = sample("01", "u-cus-1", "Nguyễn Minh Anh", "0900000301", h1, 2, "COMPLETED", "SUCCESS", now.minus(47, ChronoUnit.DAYS), "FUTA10", 58000, 0, anh);
    String c2 = sample("02", "u-cus-1", "Nguyễn Minh Anh", "0900000301", h2, 1, "COMPLETED", "SUCCESS", now.minus(32, ChronoUnit.DAYS), null, 0, 0, null);
    String c3 = sample("03", "u-cus-1", "Nguyễn Minh Anh", "0900000301", h3, 2, "COMPLETED", "SUCCESS", now.minus(23, ChronoUnit.DAYS), "SLEEPER15", 99000, 0, anh);
    String c4 = sample("04", "u-cus-1", "Nguyễn Minh Anh", "0900000301", h4, 1, "COMPLETED", "SUCCESS", now.minus(16, ChronoUnit.DAYS), null, 0, 0, null);
    String c5 = sample("05", "u-cus-1", "Nguyễn Minh Anh", "0900000301", h5, 2, "COMPLETED", "SUCCESS", now.minus(9, ChronoUnit.DAYS), "DALAT20", 0, 0, anh);
    String c6 = sample("06", "u-cus-2", "Trần Quốc Bảo", "0900000302", h6, 1, "COMPLETED", "SUCCESS", now.minus(37, ChronoUnit.DAYS), null, 0, 0, null);
    String c7 = sample("07", "u-cus-2", "Trần Quốc Bảo", "0900000302", h7, 2, "COMPLETED", "SUCCESS", now.minus(22, ChronoUnit.DAYS), null, 0, 0, new String[] {"Trần Quốc Bảo", "Trần Bích Ngọc"});
    String c8 = sample("08", "u-cus-2", "Trần Quốc Bảo", "0900000302", h8, 1, "COMPLETED", "SUCCESS", now.minus(12, ChronoUnit.DAYS), null, 0, 0, null);
    String c9 = sample("09", "u-cus-2", "Trần Quốc Bảo", "0900000302", h9, 1, "COMPLETED", "SUCCESS", now.minus(7, ChronoUnit.DAYS), null, 0, 0, null);

    // A trip that left a while ago and is still on the road (pinned: the clock does not move it).
    Map<String, Object> dalat = routeRow("rt-sg-dalat");
    Instant depart = now.minus(150, ChronoUnit.MINUTES);
    String live = generator.createTrip(dalat, false, depart, busFor(dalat, 3), 290000, "u-driver-1", true, "tr-live-01");
    generator.flush();
    List<double[]> pts = geometry.get("rt-sg-dalat").points();
    double[] pos = RouteGeometryService.pointAt(pts, 0.38);
    jdbc.update("update trip set status='DEPARTED', departed_at=?, progress_percent=38, pos_lat=?, pos_lng=?, pos_at=?, pos_source='PIN' where id=?",
        U.ts(depart), pos[0], pos[1], U.ts(now), live);
    String boarded = sample("10", "u-cus-1", "Nguyễn Minh Anh", "0900000301", live, 2, "BOARDED", "SUCCESS", now.minus(2, ChronoUnit.DAYS), null, 0, 0, anh);

    // Future trips for the cancelled and the pending order.
    String futureNt = jdbc.queryForObject("select id from trip where route_id = 'rt-sg-nhatrang' and is_reverse = false and depart_at > ? and status = 'SCHEDULED' order by depart_at limit 1 offset 3",
        String.class, U.ts(now.plus(3, ChronoUnit.DAYS)));
    String cancelled = sample("11", "u-cus-1", "Nguyễn Minh Anh", "0900000301", futureNt, 2, "CANCELLED", "REFUNDED", now.minus(1, ChronoUnit.DAYS), null, 0, 90, anh);
    String futureCt = jdbc.queryForObject("select id from trip where route_id = 'rt-sg-cantho' and is_reverse = false and depart_at > ? and status = 'SCHEDULED' order by depart_at limit 1 offset 2",
        String.class, U.ts(now.plus(2, ChronoUnit.DAYS)));
    String pending = sample("12", "u-cus-2", "Trần Quốc Bảo", "0900000302", futureCt, 2, "PENDING_PAYMENT", "PENDING", now.minus(5, ChronoUnit.MINUTES), null, 0, 0, null);

    // Reviews: 6 tied to completed orders, 4 more from other travellers.
    String[][] reviews = {
        {"rv-01", "bk-sample-01", "rt-sg-dalat", "u-cus-1", "Nguyễn Minh Anh", "5", "Xe sạch, giường êm, tài xế lái rất êm. Sẽ đi lại.", "Xe sạch,Tài xế thân thiện"},
        {"rv-02", "bk-sample-02", "rt-sg-cantho", "u-cus-1", "Nguyễn Minh Anh", "4", "Đúng giờ, wifi hơi chậm.", "Đúng giờ"},
        {"rv-03", "bk-sample-03", "rt-sg-nhatrang", "u-cus-1", "Nguyễn Minh Anh", "5", "Limousine thoải mái, có chăn và nước.", "Xe sạch,Thoải mái"},
        {"rv-04", "bk-sample-06", "rt-sg-phanthiet", "u-cus-2", "Trần Quốc Bảo", "4", "Chuyến ngắn, đến sớm hơn dự kiến.", "Đúng giờ"},
        {"rv-05", "bk-sample-07", "rt-hn-haiphong", "u-cus-2", "Trần Quốc Bảo", "5", "Nhân viên nhiệt tình, xe mới.", "Tài xế thân thiện"},
        {"rv-06", "bk-sample-09", "rt-sg-cantho", "u-cus-2", "Trần Quốc Bảo", "3", "Xe hơi nóng lúc giữa trưa.", ""},
        {"rv-07", null, "rt-sg-dalat", null, "Lê Hoàng Phúc", "5", "Đi Đà Lạt đêm rất ổn, ngủ một giấc là tới.", "Xe sạch,Thoải mái"},
        {"rv-08", null, "rt-sg-danang", null, "Phạm Ngọc Diệp", "4", "Đường dài nhưng xe êm, có điểm dừng nghỉ.", "Thoải mái"},
        {"rv-09", null, "rt-sg-nhatrang", null, "Đỗ Thanh Tâm", "5", "Giá hợp lý, đón đúng điểm hẹn.", "Đúng giờ"},
        {"rv-10", null, "rt-hn-sapa", null, "Vũ Thị Mai", "4", "Cảnh đẹp, xe leo đèo vững.", "Tài xế thân thiện"}};
    int k = 0;
    for (String[] r : reviews) {
      jdbc.update("insert into review(id,booking_id,route_id,user_id,author_name,rating,review_text,tags,created_at) values(?,?,?,?,?,?,?,?,?)",
          r[0], r[1], r[2], r[3], r[4], Integer.parseInt(r[5]), r[6], r[7], U.ts(now.minus(40 - k * 3L, ChronoUnit.DAYS)));
      k++;
    }

    // Loyalty ledger of customer 1: earnings for the five completed orders, then a bonus to reach 6.000.
    int earned = 0;
    String[] codes = {c1, c2, c3, c4, c5};
    for (int i = 0; i < codes.length; i++) {
      Map<String, Object> b = jdbc.queryForMap("select total, created_at from booking where code = ?", codes[i]);
      int earn = U.i(b.get("total")) / 1000;
      earned += earn;
      jdbc.update("insert into loyalty_txn(id,user_id,amount,reason,booking_code,created_at) values(?,?,?,?,?,?)",
          "lt-seed-" + i, "u-cus-1", earn, "Tích điểm đơn " + codes[i], codes[i], b.get("created_at"));
    }
    jdbc.update("insert into loyalty_txn(id,user_id,amount,reason,booking_code,created_at) values(?,?,?,?,?,?)",
        "lt-seed-bonus", "u-cus-1", 6000 - earned, "Điểm thưởng thành viên", null, U.ts(now.minus(100, ChronoUnit.DAYS)));

    // Convenience data for the customer screens.
    String[][] notes = {
        {"u-cus-1", "BOOKING_PAID", "Thanh toán thành công", "Vé " + boarded + " đã được xác nhận.", boarded},
        {"u-cus-1", "TRIP_DEPARTED", "Xe đã xuất bến", "Chuyến của đơn " + boarded + " đã xuất bến. Bạn có thể theo dõi xe trên bản đồ.", boarded},
        {"u-cus-1", "BOOKING_CANCELLED", "Đã hủy đơn " + cancelled, "Khoản hoàn 90% đã về ví.", cancelled},
        {"u-cus-2", "BOOKING_CREATED", "Đã tạo đơn " + pending, "Vui lòng thanh toán để giữ chỗ.", pending}};
    k = 0;
    for (String[] n : notes) {
      jdbc.update("insert into notification(id,user_id,kind,title,body,booking_code,created_at,read_at) values(?,?,?,?,?,?,?,?)",
          "nt-seed-" + k, n[0], n[1], n[2], n[3], n[4], U.ts(now.minus(k * 20L + 5, ChronoUnit.MINUTES)), k == 2 ? U.ts(now) : null);
      k++;
    }
    for (String[] v : new String[][] {{"u-cus-1", "FUTA10"}, {"u-cus-1", "GOLDONLY"}, {"u-cus-1", "NIGHTBUS"}, {"u-cus-2", "FUTA10"}, {"u-cus-3", "NEWUSER"}, {"u-cus-3", "FUTA10"}}) {
      jdbc.update("insert into user_voucher(user_id,promo_code) values(?,?)", v[0], v[1]);
    }
    jdbc.update("insert into saved_passenger(id,user_id,name,phone,id_number,created_at) values('sp-seed-1','u-cus-1','Nguyễn Minh Anh','0900000301','079090001234',?)", U.ts(now));
    jdbc.update("insert into saved_passenger(id,user_id,name,phone,id_number,created_at) values('sp-seed-2','u-cus-1','Nguyễn Gia Hân','0900000301',null,?)", U.ts(now));
    LocalDate today = LocalDate.now(U.VN);
    jdbc.update("insert into recent_search(id,user_id,origin,dest,travel_date,passengers,searched_at) values('rs-seed-1','u-cus-1',?,?,?,2,?)", HCM, "Đà Lạt", today.plusDays(3).toString(), U.ts(now.minusSeconds(3600)));
    jdbc.update("insert into recent_search(id,user_id,origin,dest,travel_date,passengers,searched_at) values('rs-seed-2','u-cus-1',?,?,?,1,?)", HCM, "Nha Trang", today.plusDays(5).toString(), U.ts(now.minusSeconds(7200)));
    jdbc.update("insert into recent_search(id,user_id,origin,dest,travel_date,passengers,searched_at) values('rs-seed-3','u-cus-1',?,?,?,1,?)", HCM, "Cần Thơ", today.plusDays(2).toString(), U.ts(now.minusSeconds(10800)));
    jdbc.update("insert into recent_address(id,user_id,address,latitude,longitude,used_at) values('ra-seed-1','u-cus-1','12 Lê Lợi, Phường Bến Nghé, Quận 1',10.7766,106.7009,?)", U.ts(now.minusSeconds(86400)));
    jdbc.update("insert into recent_address(id,user_id,address,latitude,longitude,used_at) values('ra-seed-2','u-cus-1','45 Nguyễn Huệ, Phường Bến Nghé, Quận 1',10.7740,106.7035,?)", U.ts(now.minusSeconds(172800)));
    log.info("Sample orders: {} {} {} {} {} {} {} {} {} live={} cancelled={} pending={}", c1, c2, c3, c4, c5, c6, c7, c8, c9, boarded, cancelled, pending);
  }
}
