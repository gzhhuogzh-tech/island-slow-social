package com.island.community.post.domain;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

public enum PostSourceType {

    USER(1),
    OFFICIAL(2);

    private final int code;

    PostSourceType(int code) {
        this.code = code;
    }

    public int code() {
        return code;
    }

    public static PostSourceType fromCode(int code) {
        for (PostSourceType value : values()) {
            if (value.code == code) {
                return value;
            }
        }
        throw new IllegalArgumentException("Unknown post source code: " + code);
    }

    @Converter
    public static class PersistenceConverter implements AttributeConverter<PostSourceType, Byte> {

        @Override
        public Byte convertToDatabaseColumn(PostSourceType attribute) {
            return attribute == null ? null : (byte) attribute.code;
        }

        @Override
        public PostSourceType convertToEntityAttribute(Byte dbData) {
            return dbData == null ? null : PostSourceType.fromCode(dbData.intValue());
        }
    }
}
