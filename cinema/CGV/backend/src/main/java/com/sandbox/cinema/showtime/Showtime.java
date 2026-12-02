package com.sandbox.cinema.showtime;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "showtimes")
public class Showtime {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(name = "movie_id", nullable = false) private Long movieId;
    @Column(name = "hall_id", nullable = false) private Long hallId;
    @Column(name = "starts_at", nullable = false) private Instant startsAt;
    @Column(name = "ends_at", nullable = false) private Instant endsAt;
    @Column(nullable = false) private boolean published = true;
    @Version private long version;

    protected Showtime() {}
    public Showtime(Long movieId, Long hallId, Instant startsAt, Instant endsAt) {
        this.movieId = movieId; this.hallId = hallId; this.startsAt = startsAt; this.endsAt = endsAt;
    }

    public Long getId() { return id; }
    public Long getMovieId() { return movieId; }
    public void setMovieId(Long v) { movieId = v; }
    public Long getHallId() { return hallId; }
    public void setHallId(Long v) { hallId = v; }
    public Instant getStartsAt() { return startsAt; }
    public void setStartsAt(Instant v) { startsAt = v; }
    public Instant getEndsAt() { return endsAt; }
    public void setEndsAt(Instant v) { endsAt = v; }
    public boolean isPublished() { return published; }
    public void setPublished(boolean v) { published = v; }
}
