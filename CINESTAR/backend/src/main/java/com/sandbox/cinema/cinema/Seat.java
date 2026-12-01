package com.sandbox.cinema.cinema;

import jakarta.persistence.*;

@Entity
@Table(name = "seats")
public class Seat {
    public enum Type { STANDARD, VIP, COUPLE }

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(name = "hall_id", nullable = false) private Long hallId;
    @Column(name = "row_label", nullable = false) private String rowLabel;
    @Column(name = "seat_number", nullable = false) private int seatNumber;
    @Enumerated(EnumType.STRING) @Column(name = "seat_type", nullable = false) private Type seatType;
    @Column(nullable = false) private boolean active = true;

    protected Seat() {}
    public Seat(Long hallId, String rowLabel, int seatNumber, Type type) {
        this.hallId = hallId; this.rowLabel = rowLabel; this.seatNumber = seatNumber; this.seatType = type;
    }

    public Long getId() { return id; }
    public Long getHallId() { return hallId; }
    public String getRowLabel() { return rowLabel; }
    public int getSeatNumber() { return seatNumber; }
    public Type getSeatType() { return seatType; }
    public void setSeatType(Type v) { seatType = v; }
    public boolean isActive() { return active; }
    public void setActive(boolean v) { active = v; }
    public String label() { return rowLabel + seatNumber; }
}
