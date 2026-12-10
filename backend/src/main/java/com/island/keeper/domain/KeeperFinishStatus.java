package com.island.keeper.domain;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

public enum KeeperFinishStatus {

    NORMAL(1),
    DEGRADED(2),
    BLOCKED(3),
    FAILED(4);

    private final int code;

    KeeperFinishStatus(int code) {
        this.code = code;
    }

    public int code() {
        return code;
    }

    public static KeeperFinishStatus fromCode(int code) {
        for (KeeperFinishStatus value : values()) {
            if (value.code == code) {
                return value;
            }
        }
        throw new IllegalArgumentException("Unknown keeper finish status code: " + code);
    }

    @Converter
    public static class PersistenceConverter implements AttributeConverter<KeeperFinishStatus, Byte> {

        @Override
        public Byte convertToDatabaseColumn(KeeperFinishStatus attribute) {
            return attribute == null ? null : (byte) attribute.code;
        }

        @Override
        public KeeperFinishStatus convertToEntityAttribute(Byte dbData) {
            return dbData == null ? null : KeeperFinishStatus.fromCode(dbData.intValue());
        }
    }
}
