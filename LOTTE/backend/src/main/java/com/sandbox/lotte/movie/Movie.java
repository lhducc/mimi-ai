package com.sandbox.lotte.movie;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "movies")
public class Movie {
    public enum Status { NOW_SHOWING, COMING_SOON, SPECIAL, ARCHIVED, ENDED }

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(nullable = false) private String title;
    @Column(name = "original_title") private String originalTitle;
    private String synopsis;
    @Column(name = "duration_minutes", nullable = false) private int durationMinutes;
    @Column(name = "release_date") private LocalDate releaseDate;
    @Column(name = "age_rating", nullable = false) private String ageRating;
    private String language;
    private String country;
    private String genres;
    @Column(nullable = false) private String format = "2D";
    @Column(name = "poster_hue", nullable = false) private int posterHue = 260;
    @Column(name = "trailer_url") private String trailerUrl;
    @Enumerated(EnumType.STRING) @Column(nullable = false) private Status status;
    @Version private long version;
    private String slug;
    private String director;
    @Column(name = "cast_list") private String castList;
    @Column(name = "poster_url") private String posterUrl;
    private String subtitle;
    @Column(name = "source_url") private String sourceUrl;
    @Column(name = "source_provider") private String sourceProvider;
    @Column(name = "last_verified_at") private java.time.Instant lastVerifiedAt;
    @Column(name = "data_status", nullable = false) private String dataStatus = "SIMULATED";

    public String getSlug() { return slug; }
    public String getDirector() { return director; }
    public String getCastList() { return castList; }
    public String getPosterUrl() { return posterUrl; }
    public String getSubtitle() { return subtitle; }
    public String getSourceUrl() { return sourceUrl; }
    public String getSourceProvider() { return sourceProvider; }
    public java.time.Instant getLastVerifiedAt() { return lastVerifiedAt; }
    public String getDataStatus() { return dataStatus; }

    public Long getId() { return id; }
    public String getTitle() { return title; }
    public void setTitle(String v) { title = v; }
    public String getOriginalTitle() { return originalTitle; }
    public void setOriginalTitle(String v) { originalTitle = v; }
    public String getSynopsis() { return synopsis; }
    public void setSynopsis(String v) { synopsis = v; }
    public int getDurationMinutes() { return durationMinutes; }
    public void setDurationMinutes(int v) { durationMinutes = v; }
    public LocalDate getReleaseDate() { return releaseDate; }
    public void setReleaseDate(LocalDate v) { releaseDate = v; }
    public String getAgeRating() { return ageRating; }
    public void setAgeRating(String v) { ageRating = v; }
    public String getLanguage() { return language; }
    public void setLanguage(String v) { language = v; }
    public String getCountry() { return country; }
    public void setCountry(String v) { country = v; }
    public String getGenres() { return genres; }
    public void setGenres(String v) { genres = v; }
    public String getFormat() { return format; }
    public void setFormat(String v) { format = v; }
    public int getPosterHue() { return posterHue; }
    public void setPosterHue(int v) { posterHue = v; }
    public String getTrailerUrl() { return trailerUrl; }
    public void setTrailerUrl(String v) { trailerUrl = v; }
    public Status getStatus() { return status; }
    public void setStatus(Status v) { status = v; }
}
