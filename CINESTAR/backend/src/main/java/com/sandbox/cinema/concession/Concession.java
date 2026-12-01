package com.sandbox.cinema.concession;

import jakarta.persistence.*;

@Entity
@Table(name = "concessions")
public class Concession {
    public enum Category { COMBO, POPCORN, DRINK, SNACK }

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(nullable = false) private String name;
    @Enumerated(EnumType.STRING) @Column(nullable = false) private Category category;
    private String description;
    @Column(nullable = false) private int price;
    @Column(nullable = false) private boolean available = true;

    public Long getId() { return id; }
    public String getName() { return name; }
    public void setName(String v) { name = v; }
    public Category getCategory() { return category; }
    public void setCategory(Category v) { category = v; }
    public String getDescription() { return description; }
    public void setDescription(String v) { description = v; }
    public int getPrice() { return price; }
    public void setPrice(int v) { price = v; }
    public boolean isAvailable() { return available; }
    public void setAvailable(boolean v) { available = v; }
}
