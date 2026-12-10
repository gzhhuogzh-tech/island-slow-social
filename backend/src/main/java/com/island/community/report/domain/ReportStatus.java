package com.island.community.report.domain;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

public enum ReportStatus {

    PENDING(0),
    PROCESSING(1),
    HANDLED(2),
    REJECTED(3);

    private final int code;

    ReportStatus(int code) {
        this.code = code;
    }

    public int code() {
        return code;
    }

    public static ReportStatus fromCode(int code) {
        for (ReportStatus value : values()) {
            if (value.code == code) {
                return value;
            }
        }
        throw new IllegalArgumentException("Unknown report status code: " + code);
    }

    @Converter
    public static class PersistenceConverter implements AttributeConverter<ReportStatus, Byte> {

        @Override
        public Byte convertToDatabaseColumn(ReportStatus attribute) {
            return attribute == null ? null : (byte) attribute.code;
        }

        @Override
        public ReportStatus convertToEntityAttribute(Byte dbData) {
            return dbData == null ? null : ReportStatus.fromCode(dbData.intValue());
        }
    }
}
