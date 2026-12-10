package com.island.community.tag.repository;

import com.island.community.tag.domain.CommunityPostTag;
import com.island.community.tag.domain.CommunityPostTagId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface CommunityPostTagRepository extends JpaRepository<CommunityPostTag, CommunityPostTagId> {

    @Query("select pt from CommunityPostTag pt where pt.id.postId = :postId")
    List<CommunityPostTag> findByPostId(@Param("postId") Long postId);

    @Query("select pt from CommunityPostTag pt where pt.id.tagId = :tagId")
    List<CommunityPostTag> findByTagId(@Param("tagId") Long tagId);

    @Modifying
    @Query("delete from CommunityPostTag pt where pt.id.postId = :postId")
    int deleteByPostId(@Param("postId") Long postId);

    @Query("select pt from CommunityPostTag pt where pt.id.postId in :postIds")
    List<CommunityPostTag> findByPostIds(@Param("postIds") java.util.Collection<Long> postIds);

    @Query("select pt from CommunityPostTag pt where pt.id.postId = :postId order by pt.id.tagId asc")
    List<CommunityPostTag> findByPostIdOrderByTagId(@Param("postId") Long postId);
}
