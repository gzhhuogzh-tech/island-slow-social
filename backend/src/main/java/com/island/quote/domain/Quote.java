package com.island.quote.domain;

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

import java.time.LocalDateTime;

/**
 * 场景语录。前端只按 scene 随机取，句子与启用状态都由服务端配置。
 */
@Getter
@Entity
@Table(name = "app_quote")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Quote {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false, updatable = false)
    private Long id;

    @Column(name = "content", nullable = false, length = 255)
    private String content;

    @Column(name = "scene_code", nullable = false, length = 24)
    private String sceneCode;

    @Column(name = "sort_no", nullable = false)
    private Integer sortNo;

    @Convert(converter = BooleanTinyintConverter.class)
    @Column(name = "is_enabled", nullable = false)
    private Boolean enabled;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;
}
