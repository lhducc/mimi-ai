package com.sandbox.cinema.cinema;

import jakarta.persistence.*;

@Entity
@Table(name = "halls")
public class Hall {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(name = "cinema_id", nullable = false) private Long cinemaId;
    @Column(nullable = false) private String name;
    @Column(name = "hall_type", nullable = false) private String hallType = "2D";
    @Column(nullable = false) private boolean active = true;

    protected Hall() {}
    public Hall(Long cinemaId, String name, String hallType) { this.cinemaId = cinemaId; this.name = name; this.hallType = hallType; }

    public Long getId() { return id; }
    public Long getCinemaId() { return cinemaId; }
    public String getName() { return name; }
    public void setName(String v) { name = v; }
    public String getHallType() { return hallType; }
    public void setHallType(String v) { hallType = v; }
    public boolean isActive() { return active; }
    public void setActive(boolean v) { active = v; }
}
