package com.island.user.domain;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

public enum UserStatus {

    ACTIVE(1),
    FROZEN(2),
    DELETED(3);

    private final int code;

    UserStatus(int code) {
        this.code = code;
    }

    public int code() {
        return code;
    }

    public static UserStatus fromCode(int code) {
        for (UserStatus value : values()) {
            if (value.code == code) {
                return value;
            }
        }
        throw new IllegalArgumentException("Unknown user status code: " + code);
    }

    @Converter
    public static class PersistenceConverter implements AttributeConverter<UserStatus, Byte> {

        @Override
        public Byte convertToDatabaseColumn(UserStatus attribute) {
            return attribute == null ? null : (byte) attribute.code;
        }

        @Override
        public UserStatus convertToEntityAttribute(Byte dbData) {
            return dbData == null ? null : UserStatus.fromCode(dbData.intValue());
        }
    }
}
