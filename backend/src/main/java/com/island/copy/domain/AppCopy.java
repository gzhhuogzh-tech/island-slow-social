package com.island.copy.domain;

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
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

/**
 * 界面文案配置：句子随版本调整，不该写死在客户端里。
 */
@Getter
@Entity
@Table(name = "app_copy")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class AppCopy {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false, updatable = false)
    private Long id;

    @Column(name = "copy_key", nullable = false, updatable = false, length = 64)
    private String copyKey;

    @Column(name = "content", nullable = false, length = 500)
    private String content;

    @Column(name = "sort_no", nullable = false)
    private Integer sortNo;

    @Convert(converter = BooleanTinyintConverter.class)
    @Column(name = "is_enabled", nullable = false)
    private Boolean enabled;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;
}
