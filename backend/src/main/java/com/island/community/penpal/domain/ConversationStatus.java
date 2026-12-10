package com.island.community.penpal.domain;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

public enum ConversationStatus {

    ACTIVE(1),
    CLOSED(2);

    private final int code;

    ConversationStatus(int code) {
        this.code = code;
    }

    public int code() {
        return code;
    }

    public static ConversationStatus fromCode(int code) {
        for (ConversationStatus value : values()) {
            if (value.code == code) {
                return value;
            }
        }
        throw new IllegalArgumentException("Unknown conversation status code: " + code);
    }

    @Converter
    public static class PersistenceConverter
            implements AttributeConverter<ConversationStatus, Byte> {

        @Override
        public Byte convertToDatabaseColumn(ConversationStatus attribute) {
            return attribute == null ? null : (byte) attribute.code;
        }

        @Override
        public ConversationStatus convertToEntityAttribute(Byte dbData) {
            return dbData == null ? null : ConversationStatus.fromCode(dbData.intValue());
        }
    }
}
