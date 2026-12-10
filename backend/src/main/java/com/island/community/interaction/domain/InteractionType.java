package com.island.community.interaction.domain;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

public enum InteractionType {

    WAVE(1),
    ADD_FIRE(2),
    KEEP(3);

    private final int code;

    InteractionType(int code) {
        this.code = code;
    }

    public int code() {
        return code;
    }

    public static InteractionType fromCode(int code) {
        for (InteractionType value : values()) {
            if (value.code == code) {
                return value;
            }
        }
        throw new IllegalArgumentException("Unknown interaction type code: " + code);
    }

    @Converter
    public static class PersistenceConverter implements AttributeConverter<InteractionType, Byte> {

        @Override
        public Byte convertToDatabaseColumn(InteractionType attribute) {
            return attribute == null ? null : (byte) attribute.code;
        }

        @Override
        public InteractionType convertToEntityAttribute(Byte dbData) {
            return dbData == null ? null : InteractionType.fromCode(dbData.intValue());
        }
    }
}
