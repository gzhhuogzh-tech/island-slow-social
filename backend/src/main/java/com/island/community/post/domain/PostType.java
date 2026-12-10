package com.island.community.post.domain;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

public enum PostType {

    STORY(1),
    DRIFT_BOTTLE(2);

    private final int code;

    PostType(int code) {
        this.code = code;
    }

    public int code() {
        return code;
    }

    public static PostType fromCode(int code) {
        for (PostType value : values()) {
            if (value.code == code) {
                return value;
            }
        }
        throw new IllegalArgumentException("Unknown post type code: " + code);
    }

    @Converter
    public static class PersistenceConverter implements AttributeConverter<PostType, Byte> {

        @Override
        public Byte convertToDatabaseColumn(PostType attribute) {
            return attribute == null ? null : (byte) attribute.code;
        }

        @Override
        public PostType convertToEntityAttribute(Byte dbData) {
            return dbData == null ? null : PostType.fromCode(dbData.intValue());
        }
    }
}
