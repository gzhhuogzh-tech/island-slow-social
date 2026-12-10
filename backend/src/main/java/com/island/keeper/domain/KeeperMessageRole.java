package com.island.keeper.domain;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

public enum KeeperMessageRole {

    USER(1),
    KEEPER(2),
    SYSTEM(3);

    private final int code;

    KeeperMessageRole(int code) {
        this.code = code;
    }

    public int code() {
        return code;
    }

    public static KeeperMessageRole fromCode(int code) {
        for (KeeperMessageRole value : values()) {
            if (value.code == code) {
                return value;
            }
        }
        throw new IllegalArgumentException("Unknown keeper message role code: " + code);
    }

    @Converter
    public static class PersistenceConverter implements AttributeConverter<KeeperMessageRole, Byte> {

        @Override
        public Byte convertToDatabaseColumn(KeeperMessageRole attribute) {
            return attribute == null ? null : (byte) attribute.code;
        }

        @Override
        public KeeperMessageRole convertToEntityAttribute(Byte dbData) {
            return dbData == null ? null : KeeperMessageRole.fromCode(dbData.intValue());
        }
    }
}
