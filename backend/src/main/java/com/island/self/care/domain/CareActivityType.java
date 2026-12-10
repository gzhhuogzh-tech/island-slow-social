package com.island.self.care.domain;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

public enum CareActivityType {

    BREATH(1),
    GROUNDING(2),
    SOUNDSCAPE(3);

    private final int code;

    CareActivityType(int code) {
        this.code = code;
    }

    public int code() {
        return code;
    }

    public static CareActivityType fromCode(int code) {
        for (CareActivityType value : values()) {
            if (value.code == code) {
                return value;
            }
        }
        throw new IllegalArgumentException("Unknown care activity type code: " + code);
    }

    @Converter
    public static class PersistenceConverter implements AttributeConverter<CareActivityType, Byte> {

        @Override
        public Byte convertToDatabaseColumn(CareActivityType attribute) {
            return attribute == null ? null : (byte) attribute.code;
        }

        @Override
        public CareActivityType convertToEntityAttribute(Byte dbData) {
            return dbData == null ? null : CareActivityType.fromCode(dbData.intValue());
        }
    }
}
