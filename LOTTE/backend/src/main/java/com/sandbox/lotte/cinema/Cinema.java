package com.sandbox.lotte.cinema;

import jakarta.persistence.*;

@Entity
@Table(name = "cinemas")
public class Cinema {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(nullable = false, unique = true) private String slug;
    @Column(nullable = false) private String name;
    @Column(nullable = false) private String address;
    @Column(nullable = false) private String city;
    private String hotline;
    private String description;
    @Column(nullable = false) private boolean active = true;
    private String ward;
    private java.math.BigDecimal latitude;
    private java.math.BigDecimal longitude;
    @Column(name = "location_verified", nullable = false) private boolean locationVerified;
    @Column(name = "location_source") private String locationSource;
    @Column(name = "location_updated_at") private java.time.Instant locationUpdatedAt;
    private String province;
    private String district;
    private String facilities;
    @Column(name = "source_url") private String sourceUrl;
    @Column(name = "data_status", nullable = false) private String dataStatus = "SIMULATED";

    public String getProvince() { return province; }
    public String getDistrict() { return district; }
    public String getFacilities() { return facilities; }
    public String getSourceUrl() { return sourceUrl; }
    public String getDataStatus() { return dataStatus; }

    public Long getId() { return id; }
    public String getSlug() { return slug; }
    public void setSlug(String v) { slug = v; }
    public String getName() { return name; }
    public void setName(String v) { name = v; }
    public String getAddress() { return address; }
    public void setAddress(String v) { address = v; }
    public String getCity() { return city; }
    public void setCity(String v) { city = v; }
    public String getHotline() { return hotline; }
    public void setHotline(String v) { hotline = v; }
    public String getDescription() { return description; }
    public void setDescription(String v) { description = v; }
    public boolean isActive() { return active; }
    public void setActive(boolean v) { active = v; }
    public String getWard() { return ward; }
    public void setWard(String v) { ward = v; }
    public java.math.BigDecimal getLatitude() { return latitude; }
    public java.math.BigDecimal getLongitude() { return longitude; }
    public boolean isLocationVerified() { return locationVerified; }
    public String getLocationSource() { return locationSource; }
    public java.time.Instant getLocationUpdatedAt() { return locationUpdatedAt; }
    /** Sets the location; coordinates must be both present or both null. Updates the timestamp when anything changed. */
    public void setLocation(java.math.BigDecimal lat, java.math.BigDecimal lng, boolean verified, String source) {
        boolean changed = !java.util.Objects.equals(lat, latitude) || !java.util.Objects.equals(lng, longitude)
                || verified != locationVerified || !java.util.Objects.equals(source, locationSource);
        latitude = lat; longitude = lng; locationVerified = verified && lat != null; locationSource = source;
        if (changed) locationUpdatedAt = java.time.Instant.now();
    }
}
