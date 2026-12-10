package com.island.self.service;

import com.island.common.api.ApiException;
import com.island.common.api.CursorPage;
import com.island.common.api.ErrorCode;
import com.island.common.support.Times;
import com.island.self.dto.GlimmerCreateRequest;
import com.island.self.dto.GlimmerView;
import com.island.self.glimmer.domain.SelfGlimmerNote;
import com.island.self.glimmer.repository.SelfGlimmerNoteRepository;
import com.island.self.mood.domain.MoodCode;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Slice;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class GlimmerService {

    private final SelfGlimmerNoteRepository glimmerRepository;

    @Transactional
    public GlimmerView create(Long userId, GlimmerCreateRequest request) {
        java.util.Optional<SelfGlimmerNote> existing =
                glimmerRepository.findByUserIdAndClientUuid(userId, request.clientUuid());
        if (existing.isPresent()) {
            return GlimmerView.from(existing.get());
        }
        String capsuleCode = blankToNull(request.capsuleCode());
        String content = blankToNull(request.content());
        if (capsuleCode == null && content == null) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "capsuleCode 与 content 至少给一个");
        }
        MoodCode moodCode = parseMoodCode(request.moodCode());
        SelfGlimmerNote note = new SelfGlimmerNote(userId, request.clientUuid(), capsuleCode, content,
                moodCode, Times.today(), Times.now());
        return GlimmerView.from(glimmerRepository.save(note));
    }

    @Transactional(readOnly = true)
    public CursorPage<GlimmerView> timeline(Long userId, Long cursor, int limit) {
        int size = Math.max(1, Math.min(limit, 50));
        Slice<SelfGlimmerNote> slice = cursor == null
                ? glimmerRepository.findByUserIdAndDeletedAtIsNullOrderByIdDesc(
                        userId, PageRequest.of(0, size))
                : glimmerRepository.findByUserIdAndDeletedAtIsNullAndIdLessThanOrderByIdDesc(
                        userId, cursor, PageRequest.of(0, size));
        List<GlimmerView> items = slice.getContent().stream().map(GlimmerView::from).toList();
        boolean hasMore = slice.hasNext();
        Long nextCursor = hasMore && !items.isEmpty() ? items.get(items.size() - 1).id() : null;
        return CursorPage.of(items, nextCursor, hasMore);
    }

    @Transactional
    public void delete(Long userId, Long id) {
        SelfGlimmerNote note = glimmerRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "记录不存在"));
        if (!note.isDeleted()) {
            note.setDeletedAt(Times.now());
        }
    }

    private MoodCode parseMoodCode(String code) {
        if (code == null || code.isBlank()) {
            return null;
        }
        try {
            return MoodCode.fromCode(code);
        } catch (IllegalArgumentException e) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "moodCode 取值不合法");
        }
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value;
    }
}
