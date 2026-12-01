package com.sandbox.cinema.cinema;

import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SeatRepository extends JpaRepository<Seat, Long> {
    List<Seat> findByHallIdOrderByRowLabelAscSeatNumberAsc(Long hallId);
    List<Seat> findByHallIdAndIdIn(Long hallId, Collection<Long> ids);
    long countByHallIdAndActiveTrue(Long hallId);
}
