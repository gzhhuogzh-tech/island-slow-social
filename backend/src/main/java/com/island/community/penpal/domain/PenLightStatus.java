package com.island.community.penpal.domain;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

public enum PenLightStatus {

    PENDING(0),
    ACCEPTED(1),
    DECLINED(2);

    private final int code;

    PenLightStatus(int code) {
        this.code = code;
    }

    public int code() {
        return code;
    }

    public static PenLightStatus fromCode(int code) {
        for (PenLightStatus value : values()) {
            if (value.code == code) {
                return value;
            }
        }
        throw new IllegalArgumentException("Unknown pen light status code: " + code);
    }

    @Converter
    public static class PersistenceConverter implements AttributeConverter<PenLightStatus, Byte> {

        @Override
        public Byte convertToDatabaseColumn(PenLightStatus attribute) {
            return attribute == null ? null : (byte) attribute.code;
        }

        @Override
        public PenLightStatus convertToEntityAttribute(Byte dbData) {
            return dbData == null ? null : PenLightStatus.fromCode(dbData.intValue());
        }
    }
}
