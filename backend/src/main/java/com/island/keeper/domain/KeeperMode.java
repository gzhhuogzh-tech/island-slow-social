package com.island.keeper.domain;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

public enum KeeperMode {

    HUG_ONLY("hug_only"),
    SORT_OUT("sort_out"),
    READ_STORY("read_story");

    private final String code;

    KeeperMode(String code) {
        this.code = code;
    }

    public String code() {
        return code;
    }

    public static KeeperMode fromCode(String code) {
        for (KeeperMode value : values()) {
            if (value.code.equals(code)) {
                return value;
            }
        }
        throw new IllegalArgumentException("Unknown keeper mode: " + code);
    }

    @Converter
    public static class PersistenceConverter implements AttributeConverter<KeeperMode, String> {

        @Override
        public String convertToDatabaseColumn(KeeperMode attribute) {
            return attribute == null ? null : attribute.code;
        }

        @Override
        public KeeperMode convertToEntityAttribute(String dbData) {
            return dbData == null ? null : KeeperMode.fromCode(dbData);
        }
    }
}
