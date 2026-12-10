package com.island.safety.domain;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

public enum SafetyEventSource {

    AI_INPUT(1),
    COMMUNITY_POST(2),
    GLIMMER(3),
    CLIENT_SIDE(4),
    MANUAL(5),
    PRIVATE_MESSAGE(6);

    private final int code;

    SafetyEventSource(int code) {
        this.code = code;
    }

    public int code() {
        return code;
    }

    public static SafetyEventSource fromCode(int code) {
        for (SafetyEventSource value : values()) {
            if (value.code == code) {
                return value;
            }
        }
        throw new IllegalArgumentException("Unknown safety event source code: " + code);
    }

    @Converter
    public static class PersistenceConverter implements AttributeConverter<SafetyEventSource, Byte> {

        @Override
        public Byte convertToDatabaseColumn(SafetyEventSource attribute) {
            return attribute == null ? null : (byte) attribute.code;
        }

        @Override
        public SafetyEventSource convertToEntityAttribute(Byte dbData) {
            return dbData == null ? null : SafetyEventSource.fromCode(dbData.intValue());
        }
    }
}
