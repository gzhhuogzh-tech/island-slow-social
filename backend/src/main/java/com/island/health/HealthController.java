package com.island.health;

import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * 最小可运行探针：用于 P3 阶段验证「客户端 → 后端 → 数据库」链路是否打通。
 * 不承载业务语义，不返回任何用户数据。
 */
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class HealthController {

    private final JdbcTemplate jdbcTemplate;

    @GetMapping("/health")
    public Map<String, Object> health() {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("app", "island-backend");
        body.put("time", OffsetDateTime.now(ZoneId.of("Asia/Shanghai")).toString());

        try {
            Integer one = jdbcTemplate.queryForObject("SELECT 1", Integer.class);
            String schema = jdbcTemplate.queryForObject("SELECT DATABASE()", String.class);
            Integer tableCount = jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM information_schema.tables "
                            + "WHERE table_schema = DATABASE() AND table_type = 'BASE TABLE'",
                    Integer.class);
            body.put("status", "UP");
            body.put("database", Map.of(
                    "schema", schema == null ? "" : schema,
                    "roundTrip", one != null && one == 1,
                    "tableCount", tableCount));
        } catch (RuntimeException e) {
            body.put("status", "DEGRADED");
            body.put("database", Map.of("error", e.getClass().getSimpleName()));
        }
        return body;
    }
}
