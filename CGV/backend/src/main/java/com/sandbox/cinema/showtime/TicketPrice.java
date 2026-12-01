package com.sandbox.cinema.showtime;

import com.sandbox.cinema.cinema.Seat;
import jakarta.persistence.*;

@Entity
@Table(name = "ticket_prices")
public class TicketPrice {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(name = "showtime_id", nullable = false) private Long showtimeId;
    @Enumerated(EnumType.STRING) @Column(name = "seat_type", nullable = false) private Seat.Type seatType;
    @Column(nullable = false) private int price;

    protected TicketPrice() {}
    public TicketPrice(Long showtimeId, Seat.Type seatType, int price) { this.showtimeId = showtimeId; this.seatType = seatType; this.price = price; }

    public Long getId() { return id; }
    public Long getShowtimeId() { return showtimeId; }
    public Seat.Type getSeatType() { return seatType; }
    public int getPrice() { return price; }
    public void setPrice(int v) { price = v; }
}
