package com.mimi.futa.booking;

import com.mimi.futa.auth.Auth;
import com.mimi.futa.auth.AuthUser;
import com.mimi.futa.common.Body;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
public class BookingController {
  private final BookingService bookings;
  private final PricingService pricing;

  public BookingController(BookingService bookings, PricingService pricing) {
    this.bookings = bookings;
    this.pricing = pricing;
  }

  /** Quote is available at both /quote and /bus/quote. */
  @PostMapping({"/quote", "/bus/quote"})
  public Map<String, Object> quote(@RequestBody(required = false) Map<String, Object> raw) {
    return pricing.price(Body.of(raw), pricingUser()).json();
  }

  private static AuthUser pricingUser() {
    AuthUser u = Auth.optional();
    return u == null || "admin-key".equals(u.id()) ? null : u;
  }

  @PostMapping("/bookings")
  public Map<String, Object> create(@RequestBody(required = false) Map<String, Object> raw) {
    return bookings.create(Body.of(raw), Auth.optional(), false);
  }

  /** Guest lookup by code + phone. */
  @GetMapping("/bookings/{code}")
  public Map<String, Object> lookup(@PathVariable String code, @RequestParam(required = false) String phone) {
    AuthUser u = Auth.optional();
    if ((phone == null || phone.isBlank()) && u != null) return bookings.myBooking(u, code);
    return bookings.lookupByPhone(code, phone);
  }

  @GetMapping("/me/bookings")
  public Map<String, Object> mine(@RequestParam(required = false) String status, @RequestParam(defaultValue = "0") int page,
                                  @RequestParam(defaultValue = "20") int size) {
    return bookings.myBookings(Auth.login(), status, page, size);
  }

  @GetMapping("/me/bookings/{code}")
  public Map<String, Object> mineOne(@PathVariable String code) {
    return bookings.myBooking(Auth.login(), code);
  }

  @GetMapping("/me/bookings/{code}/ticket")
  public Map<String, Object> ticket(@PathVariable String code) {
    Map<String, Object> b = bookings.myBooking(Auth.login(), code);
    b.put("e_ticket", true);
    return b;
  }

  @PostMapping("/me/bookings/{code}/cancel")
  public Map<String, Object> cancel(@PathVariable String code) {
    return bookings.cancel(code, Auth.login());
  }

  @PostMapping("/me/bookings/{code}/change")
  public Map<String, Object> change(@PathVariable String code, @RequestBody(required = false) Map<String, Object> raw) {
    Body b = Body.of(raw);
    return bookings.change(code, Auth.login(), b.req("trip_id"), b.strings("seats"));
  }

  @PostMapping("/me/bookings/{code}/review")
  public Map<String, Object> review(@PathVariable String code, @RequestBody(required = false) Map<String, Object> raw) {
    return bookings.review(code, Auth.login(), Body.of(raw));
  }
}
