package com.island.keeper.domain;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

public enum KeeperSessionStatus {

    ACTIVE(1),
    CLOSED(2);

    private final int code;

    KeeperSessionStatus(int code) {
        this.code = code;
    }

    public int code() {
        return code;
    }

    public static KeeperSessionStatus fromCode(int code) {
        for (KeeperSessionStatus value : values()) {
            if (value.code == code) {
                return value;
            }
        }
        throw new IllegalArgumentException("Unknown keeper session status code: " + code);
    }

    @Converter
    public static class PersistenceConverter implements AttributeConverter<KeeperSessionStatus, Byte> {

        @Override
        public Byte convertToDatabaseColumn(KeeperSessionStatus attribute) {
            return attribute == null ? null : (byte) attribute.code;
        }

        @Override
        public KeeperSessionStatus convertToEntityAttribute(Byte dbData) {
            return dbData == null ? null : KeeperSessionStatus.fromCode(dbData.intValue());
        }
    }
}
