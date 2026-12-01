package com.mimi.futa.trip;

import com.mimi.futa.common.Body;
import com.mimi.futa.seat.SeatService;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/bus")
public class TripController {
  private final TripService trips;
  private final SeatService seats;

  public TripController(TripService trips, SeatService seats) {
    this.trips = trips;
    this.seats = seats;
  }

  @GetMapping("/trips")
  public Map<String, Object> search(@RequestParam String origin, @RequestParam String dest, @RequestParam String date,
                                    @RequestParam(name = "return_date", required = false) String returnDate,
                                    @RequestParam(required = false) Integer passengers,
                                    @RequestParam(name = "bus_type", required = false) String busType,
                                    @RequestParam(name = "depart_from", required = false) String departFrom,
                                    @RequestParam(name = "depart_to", required = false) String departTo,
                                    @RequestParam(required = false) String sort) {
    return trips.search(origin, dest, date, returnDate, passengers, busType, departFrom, departTo, sort);
  }

  @GetMapping("/trips/{tripId}")
  public Map<String, Object> detail(@PathVariable String tripId) {
    return trips.detail(tripId);
  }

  @GetMapping("/trips/{tripId}/track")
  public Map<String, Object> track(@PathVariable String tripId) {
    return trips.track(tripId);
  }

  @PostMapping("/trips/{tripId}/hold")
  public Map<String, Object> hold(@PathVariable String tripId, @RequestBody(required = false) Map<String, Object> raw) {
    Body b = Body.of(raw);
    return seats.hold(tripId, b.strings("seats"), b.str("hold_token"));
  }

  @DeleteMapping("/trips/{tripId}/hold/{holdToken}")
  public ResponseEntity<Void> release(@PathVariable String tripId, @PathVariable String holdToken) {
    seats.release(tripId, holdToken);
    return ResponseEntity.noContent().build();
  }
}
