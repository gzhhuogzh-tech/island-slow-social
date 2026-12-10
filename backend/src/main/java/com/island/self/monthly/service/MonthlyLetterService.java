package com.island.self.monthly.service;

import com.island.common.api.ApiException;
import com.island.common.api.ErrorCode;
import com.island.common.support.Times;
import com.island.community.post.domain.PostStatus;
import com.island.community.post.repository.CommunityPostRepository;
import com.island.self.glimmer.repository.SelfGlimmerNoteRepository;
import com.island.self.monthly.dto.MonthlyLetterView;
import com.island.self.mood.domain.SelfMoodRecord;
import com.island.self.mood.repository.SelfMoodRecordRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

/**
 * 月度来信：把过去一个月岛上的记录收成一封信。缺省取「上个月」，也可以指定 YYYY-MM。
 */
@Service
@RequiredArgsConstructor
public class MonthlyLetterService {

    private static final Pattern MONTH_PATTERN = Pattern.compile("^\\d{4}-\\d{2}$");
    private static final Map<String, String> MOOD_LABELS = Map.of(
            "sunny_breeze", "晴朗微风",
            "sea_fog", "海雾弥漫",
            "undercurrent", "暗流涌动",
            "storm", "暴风骤雨");

    private final CommunityPostRepository postRepository;
    private final SelfGlimmerNoteRepository glimmerRepository;
    private final SelfMoodRecordRepository moodRepository;

    @Transactional(readOnly = true)
    public MonthlyLetterView letter(Long userId, String monthParam) {
        YearMonth month;
        if (monthParam == null || monthParam.isBlank()) {
            month = YearMonth.now(Times.ZONE).minusMonths(1);
        } else {
            if (!MONTH_PATTERN.matcher(monthParam.trim()).matches()) {
                throw new ApiException(ErrorCode.VALIDATION_FAILED, "month 取 YYYY-MM");
            }
            try {
                month = YearMonth.parse(monthParam.trim());
            } catch (DateTimeParseException e) {
                throw new ApiException(ErrorCode.VALIDATION_FAILED, "month 取 YYYY-MM");
            }
        }
        LocalDateTime from = month.atDay(1).atStartOfDay();
        LocalDateTime to = month.plusMonths(1).atDay(1).atStartOfDay();

        int posts = (int) postRepository.countPublishedBetween(userId, PostStatus.PUBLISHED, from, to);
        int glimmers = (int) glimmerRepository
                .countByUserIdAndDeletedAtIsNullAndOccurredAtBetween(userId, from, to);
        List<SelfMoodRecord> moods = moodRepository
                .findByUserIdAndDeletedAtIsNullAndOccurredAtBetweenOrderByOccurredAtAsc(userId, from, to);
        int moodDays = (int) moods.stream()
                .map(record -> record.getRecordedDate())
                .distinct()
                .count();
        Map<String, Integer> moodCounts = new LinkedHashMap<>();
        for (SelfMoodRecord record : moods) {
            String code = record.getMoodCode().code();
            moodCounts.merge(code, 1, Integer::sum);
        }
        String dominantMood = moodCounts.entrySet().stream()
                .max(Map.Entry.comparingByValue())
                .map(Map.Entry::getKey)
                .orElse(null);
        List<String> quotes = postRepository.findQuotesBetween(userId, PostStatus.PUBLISHED,
                from, to, PageRequest.of(0, 1));
        String quote = quotes.isEmpty() ? null : quotes.get(0);

        List<String> paragraphs = new ArrayList<>();
        if (posts > 0) {
            paragraphs.add("这个月，你往篝火里放了 " + posts + " 段故事。有人读到了，也有人没说话。");
        }
        if (glimmers > 0) {
            paragraphs.add("你拾到 " + glimmers + " 枚贝壳。那些很小的事，你自己记得就好。");
        }
        if (moodDays > 0) {
            String label = dominantMood == null ? null : MOOD_LABELS.get(dominantMood);
            paragraphs.add("有 " + moodDays + " 天，你记下了自己的海况"
                    + (label == null ? "。" : "；最多的是「" + label + "」。"));
        }
        boolean empty = paragraphs.isEmpty();
        if (empty) {
            paragraphs.add("这个月岛上很安静。你没留下什么，也没关系——安静也算一种过法。");
        }

        return new MonthlyLetterView(month.toString(), month.getMonthValue() + " 月的来信",
                "见字如面。", paragraphs,
                new MonthlyLetterView.Stats(posts, glimmers, moodDays, dominantMood,
                        dominantMood == null ? null : MOOD_LABELS.get(dominantMood)),
                quote, "下个月也不用急着变好。岛还在。", empty,
                Times.toOffset(Times.now()));
    }
}
