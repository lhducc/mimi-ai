package com.sandbox.cinema.concession;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ConcessionRepository extends JpaRepository<Concession, Long> {
    List<Concession> findAllByOrderByCategoryAscIdAsc();
    List<Concession> findByAvailableTrueOrderByCategoryAscIdAsc();
}
