package com.island.community.notification.domain;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

/**
 * 通知类型，code 直接落库，客户端按字符串取值。
 */
public enum NotificationType {

    WAVE("wave"),
    FIRE("fire"),
    COLLECT("collect"),
    REVIEW_PASS("review_pass"),
    REVIEW_REJECT("review_reject"),
    LETTER_ARRIVED("letter_arrived"),
    PEN_LIGHT("pen_light"),
    PEN_LETTER("pen_letter"),
    KEEPER_REPLY("keeper_reply"),
    PRIVATE_MESSAGE("private_message");

    private final String code;

    NotificationType(String code) {
        this.code = code;
    }

    public String code() {
        return code;
    }

    public static NotificationType fromCode(String code) {
        for (NotificationType value : values()) {
            if (value.code.equals(code)) {
                return value;
            }
        }
        throw new IllegalArgumentException("Unknown notification type code: " + code);
    }

    @Converter
    public static class PersistenceConverter implements AttributeConverter<NotificationType, String> {

        @Override
        public String convertToDatabaseColumn(NotificationType attribute) {
            return attribute == null ? null : attribute.code;
        }

        @Override
        public NotificationType convertToEntityAttribute(String dbData) {
            return dbData == null ? null : NotificationType.fromCode(dbData);
        }
    }
}
