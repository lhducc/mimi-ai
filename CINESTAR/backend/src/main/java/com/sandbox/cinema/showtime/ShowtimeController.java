package com.sandbox.cinema.showtime;

import com.sandbox.cinema.cinema.Seat;
import com.sandbox.cinema.security.AppPrincipal;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;
import java.time.LocalDate;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
public class ShowtimeController {
    public record ShowtimeRequest(@NotNull Long movieId, @NotNull Long hallId, @NotNull Instant startsAt, Boolean published,
                                  Map<Seat.Type, Integer> prices) {}
    public record PricesRequest(@NotNull Map<Seat.Type, Integer> prices) {}

    private final ShowtimeService service;

    public ShowtimeController(ShowtimeService service) { this.service = service; }

    @GetMapping("/api/showtimes")
    public List<ShowtimeService.ShowtimeSummary> list(@RequestParam(required = false) Long movieId,
                                                      @RequestParam(required = false) Long cinemaId,
                                                      @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return service.listPublic(movieId, cinemaId, date);
    }

    @GetMapping("/api/showtimes/{id}")
    public ShowtimeService.ShowtimeSummary get(@PathVariable Long id) { return service.summary(id, false); }

    @GetMapping("/api/showtimes/{id}/seats")
    public ShowtimeService.SeatMap seats(@PathVariable Long id, @AuthenticationPrincipal AppPrincipal p) {
        return service.seatMap(id, p == null ? null : p.id(), false);
    }

    // ---- admin

    @GetMapping("/api/admin/showtimes")
    public List<ShowtimeService.ShowtimeSummary> adminList(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        LocalDate f = from != null ? from : LocalDate.now(ShowtimeService.ZONE).minusDays(1);
        return service.listAdmin(f, to != null ? to : f.plusDays(14));
    }

    @GetMapping("/api/admin/showtimes/{id}/seats")
    public ShowtimeService.SeatMap adminSeats(@PathVariable Long id) { return service.seatMap(id, null, true); }

    @PostMapping("/api/admin/showtimes")
    @ResponseStatus(HttpStatus.CREATED)
    public ShowtimeService.ShowtimeSummary create(@Valid @RequestBody ShowtimeRequest r, @AuthenticationPrincipal AppPrincipal p) {
        Showtime s = service.create(r.movieId(), r.hallId(), r.startsAt(), r.published() == null || r.published(),
                r.prices() == null ? null : new EnumMap<>(r.prices()), p.id());
        return service.summary(s.getId(), true);
    }

    @PutMapping("/api/admin/showtimes/{id}")
    public ShowtimeService.ShowtimeSummary update(@PathVariable Long id, @Valid @RequestBody ShowtimeRequest r, @AuthenticationPrincipal AppPrincipal p) {
        service.update(id, r.movieId(), r.hallId(), r.startsAt(), r.published() == null || r.published(), p.id());
        return service.summary(id, true);
    }

    @DeleteMapping("/api/admin/showtimes/{id}")
    public void delete(@PathVariable Long id, @AuthenticationPrincipal AppPrincipal p) { service.delete(id, p.id()); }

    @GetMapping("/api/admin/showtimes/{id}/prices")
    public Map<String, Integer> prices(@PathVariable Long id) { return service.priceMap(id); }

    @PutMapping("/api/admin/showtimes/{id}/prices")
    public Map<String, Integer> setPrices(@PathVariable Long id, @Valid @RequestBody PricesRequest r, @AuthenticationPrincipal AppPrincipal p) {
        service.setPrices(id, new EnumMap<>(r.prices()), p.id());
        return service.priceMap(id);
    }
}
