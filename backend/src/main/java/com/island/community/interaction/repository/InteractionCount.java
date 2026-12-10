package com.island.community.interaction.repository;

/**
 * 互动计数聚合结果：(postId, interactionType, count)。
 */
public record InteractionCount(Long postId, Byte interactionType, Long total) {
}
