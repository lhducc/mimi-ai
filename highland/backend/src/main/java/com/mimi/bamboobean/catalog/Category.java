package com.mimi.bamboobean.catalog;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "category")
@Getter
@Setter
public class Category {

    @Id
    private String id;
    private String name;
    private String description;
    private int sortOrder;
    private String imageUrl;
    private boolean active = true;
}
