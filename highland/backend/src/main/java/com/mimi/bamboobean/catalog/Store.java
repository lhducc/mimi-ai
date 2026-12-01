package com.mimi.bamboobean.catalog;

import java.time.LocalTime;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "store")
@Getter
@Setter
public class Store {

    public enum Status { OPEN, TEMPORARILY_CLOSED }

    @Id
    private String id;
    private String name;
    private String address;
    private String district;
    private String city;
    private double latitude;
    private double longitude;
    private LocalTime openingTime;
    private LocalTime closingTime;
    @Enumerated(EnumType.STRING)
    private Status status;
    private boolean supportsDelivery;
    private boolean supportsPickup;
    private String imageUrl;
    private String phone;
}
