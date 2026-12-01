package com.sandbox.lotte.showtime;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TicketPriceRepository extends JpaRepository<TicketPrice, Long> {
    List<TicketPrice> findByShowtimeId(Long showtimeId);
}
