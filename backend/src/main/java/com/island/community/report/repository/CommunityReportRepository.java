package com.island.community.report.repository;

import com.island.community.report.domain.CommunityReport;
import com.island.community.report.domain.ReportStatus;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Slice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CommunityReportRepository extends JpaRepository<CommunityReport, Long> {

    Slice<CommunityReport> findByStatusOrderByCreatedAtAsc(ReportStatus status, Pageable pageable);

    Slice<CommunityReport> findByReporterIdOrderByCreatedAtDesc(Long reporterId, Pageable pageable);

    long countByStatus(ReportStatus status);

    long countByPostId(Long postId);

    @Query("""
            select r from CommunityReport r
             where (:status is null or r.status = :status)
             order by r.status asc, r.createdAt desc
            """)
    Slice<CommunityReport> findAdminReports(@Param("status") ReportStatus status,
                                            Pageable pageable);

    long countByStatusIn(Iterable<ReportStatus> statuses);

    @Query("""
            select count(r)
              from CommunityReport r
             where r.reporterId = :reporterId
               and r.postId = :postId
               and r.status in :statuses
            """)
    long countPendingPostReports(@Param("reporterId") Long reporterId,
                                 @Param("postId") Long postId,
                                 @Param("statuses") Iterable<ReportStatus> statuses);
}
