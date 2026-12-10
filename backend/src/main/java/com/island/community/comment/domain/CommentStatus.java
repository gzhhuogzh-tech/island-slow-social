package com.island.community.comment.domain;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

public enum CommentStatus {

    NORMAL(0),
    HIDDEN(1);

    private final int code;

    CommentStatus(int code) {
        this.code = code;
    }

    public int code() {
        return code;
    }

    public static CommentStatus fromCode(int code) {
        for (CommentStatus value : values()) {
            if (value.code == code) {
                return value;
            }
        }
        throw new IllegalArgumentException("Unknown comment status code: " + code);
    }

    @Converter
    public static class PersistenceConverter implements AttributeConverter<CommentStatus, Byte> {

        @Override
        public Byte convertToDatabaseColumn(CommentStatus attribute) {
            return attribute == null ? null : (byte) attribute.code;
        }

        @Override
        public CommentStatus convertToEntityAttribute(Byte dbData) {
            return dbData == null ? null : CommentStatus.fromCode(dbData.intValue());
        }
    }
}
