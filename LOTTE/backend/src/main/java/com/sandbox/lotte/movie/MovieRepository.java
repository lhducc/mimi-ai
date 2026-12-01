package com.sandbox.lotte.movie;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface MovieRepository extends JpaRepository<Movie, Long> {
    java.util.Optional<Movie> findBySlug(String slug);

    @Query("""
        select m from Movie m
        where (:status is null or m.status = :status)
          and (:q is null or lower(m.title) like lower(concat('%', cast(:q as string), '%'))
               or lower(m.originalTitle) like lower(concat('%', cast(:q as string), '%')))
        order by m.releaseDate desc nulls last, m.id
        """)
    List<Movie> search(@Param("status") Movie.Status status, @Param("q") String q);
}
