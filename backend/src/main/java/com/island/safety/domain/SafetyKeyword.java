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
@Table(name = "safety_keyword")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SafetyKeyword {

    @Id
    @Setter(AccessLevel.NONE)
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false, updatable = false)
    private Long id;

    @Setter(AccessLevel.NONE)
    @Column(name = "keyword_text", nullable = false, length = 128)
    private String keywordText;

    @Setter(AccessLevel.NONE)
    @Column(name = "category_code", nullable = false, length = 32)
    private String categoryCode;

    @Setter(AccessLevel.NONE)
    @Column(name = "risk_level", nullable = false)
    private Byte riskLevel;

    @Setter(AccessLevel.NONE)
    @Column(name = "action_code", nullable = false)
    private Byte actionCode;

    @Setter(AccessLevel.NONE)
    @Convert(converter = BooleanTinyintConverter.class)
    @Column(name = "is_enabled", nullable = false)
    private Boolean enabled = Boolean.TRUE;

    @Setter(AccessLevel.NONE)
    @Column(name = "remark", length = 255)
    private String remark;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    public int riskLevelValue() {
        return riskLevel == null ? 0 : Byte.toUnsignedInt(riskLevel);
    }

    public int actionCodeValue() {
        return actionCode == null ? 0 : Byte.toUnsignedInt(actionCode);
    }

    public boolean isEnabled() {
        return Boolean.TRUE.equals(enabled);
    }
}
