package com.island.community.tag.domain;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

public enum TagGroup {

    EMOTION(1),
    SCENE(2);

    private final int code;

    TagGroup(int code) {
        this.code = code;
    }

    public int code() {
        return code;
    }

    public static TagGroup fromCode(int code) {
        for (TagGroup value : values()) {
            if (value.code == code) {
                return value;
            }
        }
        throw new IllegalArgumentException("Unknown tag group code: " + code);
    }

    @Converter
    public static class PersistenceConverter implements AttributeConverter<TagGroup, Byte> {

        @Override
        public Byte convertToDatabaseColumn(TagGroup attribute) {
            return attribute == null ? null : (byte) attribute.code;
        }

        @Override
        public TagGroup convertToEntityAttribute(Byte dbData) {
            return dbData == null ? null : TagGroup.fromCode(dbData.intValue());
        }
    }
}
