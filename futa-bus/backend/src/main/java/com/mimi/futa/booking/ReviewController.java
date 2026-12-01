package com.mimi.futa.booking;

import com.mimi.futa.catalog.Lookup;
import com.mimi.futa.common.ApiException;
import com.mimi.futa.common.U;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/bus")
public class ReviewController {
  private final JdbcTemplate jdbc;
  private final Lookup lookup;

  public ReviewController(JdbcTemplate jdbc, Lookup lookup) {
    this.jdbc = jdbc;
    this.lookup = lookup;
  }

  @GetMapping("/routes/{routeId}/reviews")
  public Map<String, Object> reviews(@PathVariable String routeId) {
    Map<String, Map<String, Object>> routes = lookup.routes();
    if (!routes.containsKey(routeId)) throw ApiException.notFound("ROUTE_NOT_FOUND", "Không tìm thấy tuyến " + routeId + ".");
    List<Map<String, Object>> items = jdbc.query("select r.*, b.code as booking_code from review r left join booking b on b.id = r.booking_id "
            + "where r.route_id = ? order by r.created_at desc",
        (rs, n) -> U.m("id", rs.getString("id"), "booking_code", rs.getString("booking_code"), "route_id", rs.getString("route_id"),
            "rating", rs.getInt("rating"), "comment", rs.getString("review_text"), "tags", U.csv(rs.getString("tags")),
            "author_name", rs.getString("author_name"), "created_at", U.iso(rs.getTimestamp("created_at"))), routeId);
    double[] rt = lookup.ratings(routes).get(routeId);
    return U.m("items", items, "average", rt == null ? 0 : rt[0], "count", rt == null ? 0 : (int) rt[1]);
  }
}
