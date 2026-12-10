package com.island.self.dto;

import com.island.self.care.domain.SelfCareActivity;

import java.util.Map;

public record ActivityView(Long id, String code, int type, String name,
                           String description, Map<String, Object> config) {

    public static ActivityView from(SelfCareActivity activity) {
        return new ActivityView(activity.getId(), activity.getActivityCode(),
                activity.getActivityType().code(), activity.getActivityName(),
                activity.getDescription(), activity.getConfig());
    }
}
