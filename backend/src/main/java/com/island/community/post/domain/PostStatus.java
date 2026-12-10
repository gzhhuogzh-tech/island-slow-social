package com.island.community.post.domain;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

public enum PostStatus {

    DRAFT(0),
    PENDING_REVIEW(1),
    PUBLISHED(2),
    REJECTED(3),
    OFFLINE(4);

    private final int code;

    PostStatus(int code) {
        this.code = code;
    }

    public int code() {
        return code;
    }

    public static PostStatus fromCode(int code) {
        for (PostStatus value : values()) {
            if (value.code == code) {
                return value;
            }
        }
        throw new IllegalArgumentException("Unknown post status code: " + code);
    }

    @Converter
    public static class PersistenceConverter implements AttributeConverter<PostStatus, Byte> {

        @Override
        public Byte convertToDatabaseColumn(PostStatus attribute) {
            return attribute == null ? null : (byte) attribute.code;
        }

        @Override
        public PostStatus convertToEntityAttribute(Byte dbData) {
            return dbData == null ? null : PostStatus.fromCode(dbData.intValue());
        }
    }
}
