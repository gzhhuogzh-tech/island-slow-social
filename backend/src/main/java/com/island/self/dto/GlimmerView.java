package com.island.self.dto;

import com.island.self.glimmer.domain.SelfGlimmerNote;

import java.time.LocalDate;

public record GlimmerView(Long id, String capsuleCode, String content,
                          String moodCode, LocalDate noteDate) {

    public static GlimmerView from(SelfGlimmerNote note) {
        return new GlimmerView(note.getId(), note.getCapsuleCode(), note.getContent(),
                note.getMoodCode() == null ? null : note.getMoodCode().code(), note.getNoteDate());
    }
}
