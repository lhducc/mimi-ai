package com.sandbox.cinema.cinema;

import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface HallRepository extends JpaRepository<Hall, Long> {
    List<Hall> findByCinemaIdOrderByNameAsc(Long cinemaId);

    /** Serialises schedule changes per hall so overlap checks cannot race. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select h from Hall h where h.id = :id")
    Optional<Hall> lockById(@Param("id") Long id);
}
