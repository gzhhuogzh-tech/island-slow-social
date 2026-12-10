package com.island.common.persistence;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

/**
 * MySQL TINYINT(1) 与 Java Boolean 的显式映射。
 *
 * <p>不使用 Hibernate 默认的 BIT 映射，避免数据库列类型校验出现偏差。</p>
 */
@Converter
public class BooleanTinyintConverter implements AttributeConverter<Boolean, Byte> {

    @Override
    public Byte convertToDatabaseColumn(Boolean attribute) {
        if (attribute == null) {
            return null;
        }
        return attribute ? (byte) 1 : (byte) 0;
    }

    @Override
    public Boolean convertToEntityAttribute(Byte dbData) {
        if (dbData == null) {
            return null;
        }
        return dbData != 0;
    }
}
