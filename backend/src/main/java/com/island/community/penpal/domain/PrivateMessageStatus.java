package com.island.community.penpal.domain;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

public enum PrivateMessageStatus {

    NORMAL(1),
    RECALLED(2);

    private final int code;

    PrivateMessageStatus(int code) {
        this.code = code;
    }

    public int code() {
        return code;
    }

    public static PrivateMessageStatus fromCode(int code) {
        for (PrivateMessageStatus value : values()) {
            if (value.code == code) {
                return value;
            }
        }
        throw new IllegalArgumentException("Unknown private message status code: " + code);
    }

    @Converter
    public static class PersistenceConverter
            implements AttributeConverter<PrivateMessageStatus, Byte> {

        @Override
        public Byte convertToDatabaseColumn(PrivateMessageStatus attribute) {
            return attribute == null ? null : (byte) attribute.code;
        }

        @Override
        public PrivateMessageStatus convertToEntityAttribute(Byte dbData) {
            return dbData == null ? null : PrivateMessageStatus.fromCode(dbData.intValue());
        }
    }
}
