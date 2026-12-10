package com.island.self.care.domain;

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
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.annotations.UpdateTimestamp;
import org.hibernate.type.SqlTypes;

import java.time.LocalDateTime;
import java.util.Map;

@Getter
@Entity
@Table(name = "self_care_activity")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SelfCareActivity {

    @Id
    @Setter(AccessLevel.NONE)
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false, updatable = false)
    private Long id;

    @Setter(AccessLevel.NONE)
    @Column(name = "activity_code", nullable = false, updatable = false, length = 40)
    private String activityCode;

    @Setter(AccessLevel.NONE)
    @Convert(converter = CareActivityType.PersistenceConverter.class)
    @Column(name = "activity_type", nullable = false, updatable = false)
    private CareActivityType activityType;

    @Setter(AccessLevel.NONE)
    @Column(name = "activity_name", nullable = false, length = 64)
    private String activityName;

    @Setter(AccessLevel.NONE)
    @Column(name = "description", length = 512)
    private String description;

    @Setter(AccessLevel.NONE)
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "config_json", nullable = false, columnDefinition = "json")
    private Map<String, Object> config;

    @Setter(AccessLevel.NONE)
    @Column(name = "sort_no", nullable = false)
    private Integer sortNo = 0;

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

    public boolean isActive() {
        return Boolean.TRUE.equals(active);
    }
}
