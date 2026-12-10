package com.island.community.report.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Getter
@Entity
@Table(name = "community_report")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class CommunityReport {

    @Id
    @Setter(AccessLevel.NONE)
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false, updatable = false)
    private Long id;

    @Setter(AccessLevel.NONE)
    @Column(name = "reporter_id", nullable = false, updatable = false)
    private Long reporterId;

    @Setter(AccessLevel.NONE)
    @Column(name = "post_id", updatable = false)
    private Long postId;

    @Setter(AccessLevel.NONE)
    @Column(name = "reported_user_id", updatable = false)
    private Long reportedUserId;

    @Setter(AccessLevel.NONE)
    @Column(name = "private_message_id", updatable = false)
    private Long privateMessageId;

    @Setter(AccessLevel.NONE)
    @Column(name = "reason_code", nullable = false, updatable = false, length = 32)
    private String reasonCode;

    @Setter(AccessLevel.NONE)
    @Column(name = "description", updatable = false, length = 500)
    private String description;

    @Setter
    @Convert(converter = ReportStatus.PersistenceConverter.class)
    @Column(name = "status", nullable = false)
    private ReportStatus status = ReportStatus.PENDING;

    @Setter
    @Column(name = "handled_by")
    private Long handledBy;

    @Setter
    @Column(name = "handled_at")
    private LocalDateTime handledAt;

    @Setter
    @Column(name = "handle_note", length = 500)
    private String handleNote;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    public static CommunityReport onPost(Long reporterId, Long postId,
                                         String reasonCode, String description) {
        requireTarget(postId);
        CommunityReport report = base(reporterId, reasonCode, description);
        report.postId = postId;
        return report;
    }

    public static CommunityReport onUser(Long reporterId, Long reportedUserId,
                                         String reasonCode, String description) {
        requireTarget(reportedUserId);
        if (reportedUserId.equals(reporterId)) {
            throw new IllegalArgumentException("A user cannot report themselves");
        }
        CommunityReport report = base(reporterId, reasonCode, description);
        report.reportedUserId = reportedUserId;
        return report;
    }

    public static CommunityReport onPrivateMessage(Long reporterId, Long privateMessageId,
                                                    String reasonCode, String description) {
        requireTarget(privateMessageId);
        CommunityReport report = base(reporterId, reasonCode, description);
        report.privateMessageId = privateMessageId;
        return report;
    }

    private static CommunityReport base(Long reporterId, String reasonCode, String description) {
        if (reporterId == null) {
            throw new IllegalArgumentException("Reporter is required");
        }
        if (reasonCode == null || reasonCode.isBlank()) {
            throw new IllegalArgumentException("Report reason is required");
        }
        CommunityReport report = new CommunityReport();
        report.reporterId = reporterId;
        report.reasonCode = reasonCode;
        report.description = description;
        return report;
    }

    private static void requireTarget(Long targetId) {
        if (targetId == null) {
            throw new IllegalArgumentException("Report target is required");
        }
    }

    public boolean isPending() {
        return status == ReportStatus.PENDING || status == ReportStatus.PROCESSING;
    }
}
