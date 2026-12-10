package com.island.community.post.dto;

import com.island.community.tag.dto.TagView;

import java.time.OffsetDateTime;
import java.util.List;

public record MyPostItem(Long id, String postNo, int postType, String title, String excerpt,
                         String quote, int status, boolean isAnonymous,
                         List<TagView> tags, long waveCount, long fireCount,
                         OffsetDateTime publishedAt, String reviewNote, OffsetDateTime updatedAt) {
}
