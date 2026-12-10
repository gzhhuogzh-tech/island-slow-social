package com.island.community.post.dto;

import com.island.community.tag.dto.TagView;

import java.time.OffsetDateTime;
import java.util.List;

public record PostDetailView(Long id, String postNo, int postType, String title, String excerpt,
                             String quote, String authorAlias, String authorAvatarUrl,
                             boolean isAnonymous,
                             List<TagView> tags, long waveCount, long fireCount,
                             OffsetDateTime publishedAt,
                             String stageReef, String stageAnchor, String stageCoast,
                             String content, List<Integer> myInteractions, boolean isMine) {
}
