package com.sandbox.lotte.movie;

import com.sandbox.lotte.common.ApiException;
import com.sandbox.lotte.common.AuditService;
import com.sandbox.lotte.security.AppPrincipal;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.LocalDate;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
public class MovieController {
    public record MovieResponse(Long id, String title, String originalTitle, String synopsis, int durationMinutes,
                                LocalDate releaseDate, String ageRating, String language, String country, String genres,
                                String format, int posterHue, String trailerUrl, String status, String slug, String director,
                                String cast, String posterUrl, String subtitle, String sourceUrl, String sourceProvider,
                                java.time.Instant lastVerifiedAt, String dataStatus) {
        public static MovieResponse of(Movie m) {
            return new MovieResponse(m.getId(), m.getTitle(), m.getOriginalTitle(), m.getSynopsis(), m.getDurationMinutes(),
                    m.getReleaseDate(), m.getAgeRating(), m.getLanguage(), m.getCountry(), m.getGenres(), m.getFormat(),
                    m.getPosterHue(), m.getTrailerUrl(), m.getStatus().name(), m.getSlug() != null ? m.getSlug() : String.valueOf(m.getId()),
                    m.getDirector(), m.getCastList(), m.getPosterUrl(), m.getSubtitle(), m.getSourceUrl(), m.getSourceProvider(),
                    m.getLastVerifiedAt(), m.getDataStatus());
        }
    }

    public record MovieRequest(@NotBlank @Size(max = 200) String title, @Size(max = 200) String originalTitle,
                               @Size(max = 4000) String synopsis, @NotNull @Min(1) @Max(600) Integer durationMinutes,
                               LocalDate releaseDate, @NotBlank @Pattern(regexp = "P|K|T13|T16|T18") String ageRating,
                               @Size(max = 60) String language, @Size(max = 60) String country, @Size(max = 200) String genres,
                               @NotBlank @Pattern(regexp = "2D|3D|IMAX|PREMIUM") String format,
                               @NotNull @Min(0) @Max(359) Integer posterHue,
                               @Pattern(regexp = "^$|^https://.*", message = "Trailer phải là URL https") @Size(max = 400) String trailerUrl,
                               @NotNull Movie.Status status) {}

    private final MovieRepository movies;
    private final AuditService audit;
    private final JdbcTemplate jdbc;

    public MovieController(MovieRepository movies, AuditService audit, JdbcTemplate jdbc) {
        this.movies = movies; this.audit = audit; this.jdbc = jdbc;
    }

    @GetMapping("/api/movies")
    public List<MovieResponse> list(@RequestParam(required = false) Movie.Status status, @RequestParam(required = false) String q) {
        String query = q == null || q.isBlank() ? null : q.trim();
        return movies.search(status, query).stream()
                .filter(m -> status != null || m.getStatus() != Movie.Status.ARCHIVED)
                .map(MovieResponse::of).toList();
    }

    @GetMapping("/api/movies/{id:[0-9]+}")
    public MovieResponse get(@PathVariable Long id) {
        return MovieResponse.of(movies.findById(id).orElseThrow(() -> ApiException.notFound("Phim")));
    }

    /** Lookup by public slug (falls back to numeric id for admin-created movies without slug). */
    @GetMapping("/api/movies/by-slug/{slug}")
    public MovieResponse bySlug(@PathVariable String slug) {
        return movies.findBySlug(slug).or(() -> slug.matches("[0-9]+") ? movies.findById(Long.valueOf(slug)) : java.util.Optional.empty())
                .map(MovieResponse::of).orElseThrow(() -> ApiException.notFound("Phim"));
    }

    @GetMapping("/api/admin/movies")
    public List<MovieResponse> adminList() {
        return movies.findAll().stream().map(MovieResponse::of).toList();
    }

    @PostMapping("/api/admin/movies")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public MovieResponse create(@Valid @RequestBody MovieRequest r, @AuthenticationPrincipal AppPrincipal p) {
        Movie m = new Movie();
        apply(m, r);
        m = movies.save(m);
        audit.record(p.id(), "MOVIE_CREATE", "movie", m.getId(), m.getTitle());
        return MovieResponse.of(m);
    }

    @PutMapping("/api/admin/movies/{id}")
    @Transactional
    public MovieResponse update(@PathVariable Long id, @Valid @RequestBody MovieRequest r, @AuthenticationPrincipal AppPrincipal p) {
        Movie m = movies.findById(id).orElseThrow(() -> ApiException.notFound("Phim"));
        apply(m, r);
        audit.record(p.id(), "MOVIE_UPDATE", "movie", id, m.getTitle());
        return MovieResponse.of(m);
    }

    /** Movies with showtimes are archived instead of deleted to keep booking history intact. */
    @DeleteMapping("/api/admin/movies/{id}")
    @Transactional
    public void delete(@PathVariable Long id, @AuthenticationPrincipal AppPrincipal p) {
        Movie m = movies.findById(id).orElseThrow(() -> ApiException.notFound("Phim"));
        Integer used = jdbc.queryForObject("SELECT count(*) FROM showtimes WHERE movie_id = ?", Integer.class, id);
        if (used != null && used > 0) {
            m.setStatus(Movie.Status.ARCHIVED);
            audit.record(p.id(), "MOVIE_ARCHIVE", "movie", id, m.getTitle());
        } else {
            movies.delete(m);
            audit.record(p.id(), "MOVIE_DELETE", "movie", id, m.getTitle());
        }
    }

    private static void apply(Movie m, MovieRequest r) {
        m.setTitle(r.title().trim());
        m.setOriginalTitle(blank(r.originalTitle()));
        m.setSynopsis(blank(r.synopsis()));
        m.setDurationMinutes(r.durationMinutes());
        m.setReleaseDate(r.releaseDate());
        m.setAgeRating(r.ageRating());
        m.setLanguage(blank(r.language()));
        m.setCountry(blank(r.country()));
        m.setGenres(blank(r.genres()));
        m.setFormat(r.format());
        m.setPosterHue(r.posterHue());
        m.setTrailerUrl(blank(r.trailerUrl()));
        m.setStatus(r.status());
    }

    private static String blank(String s) { return s == null || s.isBlank() ? null : s.trim(); }
}
