package com.island.self.mood.domain;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

public enum MoodCode {

    SUNNY_BREEZE("sunny_breeze"),
    SEA_FOG("sea_fog"),
    UNDERCURRENT("undercurrent"),
    STORM("storm");

    private final String code;

    MoodCode(String code) {
        this.code = code;
    }

    public String code() {
        return code;
    }

    public static MoodCode fromCode(String code) {
        for (MoodCode value : values()) {
            if (value.code.equals(code)) {
                return value;
            }
        }
        throw new IllegalArgumentException("Unknown mood code: " + code);
    }

    @Converter
    public static class PersistenceConverter implements AttributeConverter<MoodCode, String> {

        @Override
        public String convertToDatabaseColumn(MoodCode attribute) {
            return attribute == null ? null : attribute.code;
        }

        @Override
        public MoodCode convertToEntityAttribute(String dbData) {
            return dbData == null ? null : MoodCode.fromCode(dbData);
        }
    }
}
