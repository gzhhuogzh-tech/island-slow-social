package com.island.common.api;

import java.util.List;

/**
 * 游标分页：nextCursor 为 null 表示没有下一页。
 */
public record CursorPage<T>(List<T> items, Long nextCursor, boolean hasMore) {

    public static <T> CursorPage<T> of(List<T> items, Long nextCursor, boolean hasMore) {
        return new CursorPage<>(items, nextCursor, hasMore);
    }
}
