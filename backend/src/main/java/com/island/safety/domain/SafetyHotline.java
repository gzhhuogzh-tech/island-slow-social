package com.island.safety.domain;

import com.island.common.persistence.BooleanTinyintConverter;
import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

@Getter
@Entity
@Table(name = "safety_hotline")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SafetyHotline {

    @Id
    @Setter(AccessLevel.NONE)
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false, updatable = false)
    private Long id;

    @Setter(AccessLevel.NONE)
    @Column(name = "hotline_name", nullable = false, length = 64)
    private String hotlineName;

    @Setter(AccessLevel.NONE)
    @Column(name = "phone", nullable = false, length = 32)
    private String phone;

    @Setter(AccessLevel.NONE)
    @Column(name = "region_code", nullable = false, length = 16)
    private String regionCode = "CN";

    @Setter(AccessLevel.NONE)
    @Column(name = "service_hours", length = 64)
    private String serviceHours;

    @Setter(AccessLevel.NONE)
    @Column(name = "priority", nullable = false)
    private Integer priority = 0;

    @Setter(AccessLevel.NONE)
    @Convert(converter = BooleanTinyintConverter.class)
    @Column(name = "is_default", nullable = false)
    private Boolean defaultHotline = Boolean.FALSE;

    @Setter(AccessLevel.NONE)
    @Convert(converter = BooleanTinyintConverter.class)
    @Column(name = "status", nullable = false)
    private Boolean active = Boolean.TRUE;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    public boolean isDefaultHotline() {
        return Boolean.TRUE.equals(defaultHotline);
    }

    public boolean isActive() {
        return Boolean.TRUE.equals(active);
    }
}
