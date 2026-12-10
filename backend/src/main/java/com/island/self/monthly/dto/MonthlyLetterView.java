package com.island.self.monthly.dto;

import java.time.OffsetDateTime;
import java.util.List;

public record MonthlyLetterView(String month, String title, String greeting,
                                List<String> paragraphs, Stats stats, String quote,
                                String closing, boolean empty, OffsetDateTime generatedAt) {

    public record Stats(int posts, int glimmers, int moodDays, String dominantMood,
                        String dominantMoodLabel) {
    }
}
