package com.island.common.support;

import org.springframework.stereotype.Component;

import java.util.Locale;
import java.util.UUID;

/** 业务编号仍使用原格式，但数值来源改为数据库自增主键，避免 max(id)+1 并发重号。 */
@Component
public class BusinessNoGenerator {

    /** 同事务内的临时占位值，提交前会被正式编号替换，不对外暴露。 */
    public String temporary() {
        return UUID.randomUUID().toString().replace("-", "");
    }

    public String format(String prefix, Long id) {
        if (id == null) {
            throw new IllegalStateException("生成业务编号前必须先持久化并取得主键");
        }
        return prefix + String.format(Locale.ROOT, "%06d", id);
    }
}
