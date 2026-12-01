package com.sandbox.lotte.cinema;

import com.sandbox.lotte.common.ApiException;
import com.sandbox.lotte.common.AuditService;
import com.sandbox.lotte.security.AppPrincipal;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.List;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
public class CinemaController {
    public record CinemaResponse(Long id, String slug, String name, String address, String city, String hotline,
                                 String description, boolean active, String ward, Double latitude, Double longitude,
                                 boolean locationVerified, String locationSource, java.time.Instant locationUpdatedAt,
                                 String province, String district, String facilities, String sourceUrl, String dataStatus) {
        static CinemaResponse of(Cinema c) {
            return new CinemaResponse(c.getId(), c.getSlug(), c.getName(), c.getAddress(), c.getCity(), c.getHotline(), c.getDescription(), c.isActive(),
                    c.getWard(), c.getLatitude() == null ? null : c.getLatitude().doubleValue(), c.getLongitude() == null ? null : c.getLongitude().doubleValue(),
                    c.isLocationVerified(), c.getLocationSource(), c.getLocationUpdatedAt(),
                    c.getProvince(), c.getDistrict(), c.getFacilities(), c.getSourceUrl(), c.getDataStatus());
        }
    }
    public record CinemaRequest(@NotBlank @Pattern(regexp = "[a-z0-9-]{3,80}", message = "slug chỉ gồm a-z, 0-9, -") String slug,
                                @NotBlank @Size(max = 120) String name, @NotBlank @Size(max = 255) String address,
                                @NotBlank @Size(max = 80) String city, @Size(max = 30) String hotline,
                                @Size(max = 2000) String description, Boolean active,
                                @Size(max = 80) String ward,
                                @DecimalMin("-90") @DecimalMax("90") Double latitude, @DecimalMin("-180") @DecimalMax("180") Double longitude,
                                Boolean locationVerified, @Size(max = 255) String locationSource) {}
    public record HallResponse(Long id, Long cinemaId, String name, String hallType, boolean active, long capacity) {}
    public record HallRequest(@NotNull Long cinemaId, @NotBlank @Size(max = 60) String name,
                              @NotBlank @Pattern(regexp = "2D|3D|IMAX|PREMIUM") String hallType,
                              @NotNull @Min(1) @Max(20) Integer rows, @NotNull @Min(1) @Max(30) Integer seatsPerRow,
                              @Size(max = 20) List<@Pattern(regexp = "[A-T]") String> vipRows,
                              @Min(0) @Max(15) Integer coupleSeats) {}
    public record HallUpdateRequest(@NotBlank @Size(max = 60) String name,
                                    @NotBlank @Pattern(regexp = "2D|3D|IMAX|PREMIUM") String hallType, @NotNull Boolean active) {}
    public record SeatResponse(Long id, String row, int number, String type, boolean active) {}
    public record SeatUpdateRequest(@NotNull Seat.Type type, @NotNull Boolean active) {}

    private final CinemaRepository cinemas;
    private final HallRepository halls;
    private final SeatRepository seats;
    private final AuditService audit;
    private final JdbcTemplate jdbc;

    public CinemaController(CinemaRepository cinemas, HallRepository halls, SeatRepository seats, AuditService audit, JdbcTemplate jdbc) {
        this.cinemas = cinemas; this.halls = halls; this.seats = seats; this.audit = audit; this.jdbc = jdbc;
    }

    /** Active cinemas; optional accent-insensitive search (name, address, ward, city) and exact city filter. */
    @GetMapping("/api/cinemas")
    public List<CinemaResponse> list(@RequestParam(required = false) String search, @RequestParam(required = false) String city) {
        String q = Geo.fold(search), cty = Geo.fold(city);
        return cinemas.findAllByOrderByIdAsc().stream().filter(Cinema::isActive)
                .filter(c -> cty.isEmpty() || Geo.fold(c.getCity()).equals(cty))
                .filter(c -> q.isEmpty() || java.util.Arrays.stream(q.split("\\s+")).allMatch(t ->
                        Geo.fold(c.getName() + " " + c.getAddress() + " " + c.getWard() + " " + c.getCity()).contains(t)))
                .map(CinemaResponse::of).toList();
    }

    @GetMapping("/api/cinemas/{id}")
    public CinemaResponse get(@PathVariable Long id) {
        Cinema c = cinemas.findById(id).filter(Cinema::isActive).orElseThrow(() -> ApiException.notFound("Rạp"));
        return CinemaResponse.of(c);
    }

    // ---------------- admin: cinemas

    @GetMapping("/api/admin/cinemas")
    public List<CinemaResponse> adminList() { return cinemas.findAllByOrderByIdAsc().stream().map(CinemaResponse::of).toList(); }

    @PostMapping("/api/admin/cinemas")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public CinemaResponse create(@Valid @RequestBody CinemaRequest r, @AuthenticationPrincipal AppPrincipal p) {
        Cinema c = new Cinema();
        apply(c, r);
        c = cinemas.save(c);
        audit.record(p.id(), "CINEMA_CREATE", "cinema", c.getId(), c.getName());
        return CinemaResponse.of(c);
    }

    @PutMapping("/api/admin/cinemas/{id}")
    @Transactional
    public CinemaResponse update(@PathVariable Long id, @Valid @RequestBody CinemaRequest r, @AuthenticationPrincipal AppPrincipal p) {
        Cinema c = cinemas.findById(id).orElseThrow(() -> ApiException.notFound("Rạp"));
        apply(c, r);
        audit.record(p.id(), "CINEMA_UPDATE", "cinema", id, c.getName());
        return CinemaResponse.of(c);
    }

    private static void apply(Cinema c, CinemaRequest r) {
        c.setSlug(r.slug()); c.setName(r.name().trim()); c.setAddress(r.address().trim()); c.setCity(r.city().trim());
        c.setHotline(r.hotline()); c.setDescription(r.description()); c.setActive(r.active() == null || r.active());
        c.setWard(r.ward() == null || r.ward().isBlank() ? null : r.ward().trim());
        if ((r.latitude() == null) != (r.longitude() == null))
            throw ApiException.badRequest("INVALID_COORDINATES", "Cần nhập đủ cả vĩ độ và kinh độ, hoặc bỏ trống cả hai");
        if (r.latitude() != null) Geo.validate(r.latitude(), r.longitude());
        c.setLocation(r.latitude() == null ? null : java.math.BigDecimal.valueOf(r.latitude()).setScale(6, java.math.RoundingMode.HALF_UP),
                r.longitude() == null ? null : java.math.BigDecimal.valueOf(r.longitude()).setScale(6, java.math.RoundingMode.HALF_UP),
                Boolean.TRUE.equals(r.locationVerified()), r.locationSource() == null || r.locationSource().isBlank() ? null : r.locationSource().trim());
    }

    // ---------------- admin: halls + seats

    @GetMapping("/api/admin/halls")
    public List<HallResponse> hallList(@RequestParam(required = false) Long cinemaId) {
        return jdbc.query("""
            SELECT h.id, h.cinema_id, h.name, h.hall_type, h.active,
                   (SELECT count(*) FROM seats s WHERE s.hall_id = h.id AND s.active) cap
            FROM halls h WHERE (?::bigint IS NULL OR h.cinema_id = ?) ORDER BY h.cinema_id, h.name
            """, (rs, i) -> new HallResponse(rs.getLong(1), rs.getLong(2), rs.getString(3), rs.getString(4), rs.getBoolean(5), rs.getLong(6)),
            cinemaId, cinemaId);
    }

    @PostMapping("/api/admin/halls")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public HallResponse createHall(@Valid @RequestBody HallRequest r, @AuthenticationPrincipal AppPrincipal p) {
        if (!cinemas.existsById(r.cinemaId())) throw ApiException.notFound("Rạp");
        Hall h = halls.save(new Hall(r.cinemaId(), r.name().trim(), r.hallType()));
        Set<String> vip = r.vipRows() == null ? Set.of() : Set.copyOf(r.vipRows());
        int count = 0;
        for (int i = 0; i < r.rows(); i++) {
            String row = String.valueOf((char) ('A' + i));
            for (int n = 1; n <= r.seatsPerRow(); n++) {
                seats.save(new Seat(h.getId(), row, n, vip.contains(row) ? Seat.Type.VIP : Seat.Type.STANDARD));
                count++;
            }
        }
        int couples = r.coupleSeats() == null ? 0 : r.coupleSeats();
        if (couples > 0) {
            String row = String.valueOf((char) ('A' + r.rows()));
            for (int n = 1; n <= couples; n++) { seats.save(new Seat(h.getId(), row, n, Seat.Type.COUPLE)); count++; }
        }
        audit.record(p.id(), "HALL_CREATE", "hall", h.getId(), h.getName() + " seats=" + count);
        return new HallResponse(h.getId(), h.getCinemaId(), h.getName(), h.getHallType(), h.isActive(), count);
    }

    @PutMapping("/api/admin/halls/{id}")
    @Transactional
    public HallResponse updateHall(@PathVariable Long id, @Valid @RequestBody HallUpdateRequest r, @AuthenticationPrincipal AppPrincipal p) {
        Hall h = halls.findById(id).orElseThrow(() -> ApiException.notFound("Phòng chiếu"));
        if (!Boolean.TRUE.equals(r.active())) {
            Integer activeBookings = jdbc.queryForObject("""
                SELECT count(*) FROM bookings b JOIN showtimes s ON s.id = b.showtime_id
                WHERE s.hall_id = ? AND s.ends_at > now()
                  AND (b.status = 'CONFIRMED' OR (b.status = 'PENDING_PAYMENT' AND b.hold_expires_at > now()))
                """, Integer.class, id);
            if (activeBookings != null && activeBookings > 0)
                throw ApiException.conflict("ROOM_HAS_ACTIVE_BOOKINGS", "Phòng chiếu đang có vé đã bán hoặc đang giữ ghế, không thể vô hiệu hoá");
        }
        h.setName(r.name().trim()); h.setHallType(r.hallType()); h.setActive(r.active());
        audit.record(p.id(), "HALL_UPDATE", "hall", id, h.getName());
        return new HallResponse(h.getId(), h.getCinemaId(), h.getName(), h.getHallType(), h.isActive(), seats.countByHallIdAndActiveTrue(id));
    }

    @GetMapping("/api/admin/halls/{id}/seats")
    public List<SeatResponse> hallSeats(@PathVariable Long id) {
        return seats.findByHallIdOrderByRowLabelAscSeatNumberAsc(id).stream()
                .map(s -> new SeatResponse(s.getId(), s.getRowLabel(), s.getSeatNumber(), s.getSeatType().name(), s.isActive())).toList();
    }

    @PutMapping("/api/admin/seats/{id}")
    @Transactional
    public SeatResponse updateSeat(@PathVariable Long id, @Valid @RequestBody SeatUpdateRequest r, @AuthenticationPrincipal AppPrincipal p) {
        Seat s = seats.findById(id).orElseThrow(() -> ApiException.notFound("Ghế"));
        if (!Boolean.TRUE.equals(r.active()) || s.getSeatType() != r.type()) {
            Integer soldOrHeld = jdbc.queryForObject("""
                SELECT count(*) FROM booking_seats bs JOIN bookings b ON b.id = bs.booking_id JOIN showtimes st ON st.id = bs.showtime_id
                WHERE bs.seat_id = ? AND bs.active AND st.ends_at > now()
                  AND (b.status = 'CONFIRMED' OR (b.status = 'PENDING_PAYMENT' AND b.hold_expires_at > now()))
                """, Integer.class, id);
            if (soldOrHeld != null && soldOrHeld > 0)
                throw ApiException.conflict("SEAT_ALREADY_SOLD", "Ghế đang có vé đã bán hoặc đang giữ, không thể khoá/đổi loại");
        }
        s.setSeatType(r.type()); s.setActive(r.active());
        audit.record(p.id(), "SEAT_UPDATE", "seat", id, r.type() + " active=" + r.active());
        return new SeatResponse(s.getId(), s.getRowLabel(), s.getSeatNumber(), s.getSeatType().name(), s.isActive());
    }
}
