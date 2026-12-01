package com.sandbox.cinema.showtime;

import java.time.Instant;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ShowtimeRepository extends JpaRepository<Showtime, Long> {
    @Query("""
        select count(s) > 0 from Showtime s
        where s.hallId = :hallId and (:excludeId is null or s.id <> :excludeId)
          and s.startsAt < :blockedUntil and s.endsAt > :blockedFrom
        """)
    boolean overlaps(@Param("hallId") Long hallId, @Param("excludeId") Long excludeId,
                     @Param("blockedFrom") Instant blockedFrom, @Param("blockedUntil") Instant blockedUntil);

    boolean existsByStartsAtAfter(Instant t);
}
