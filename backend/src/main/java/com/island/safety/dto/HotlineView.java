package com.island.safety.dto;

import com.island.safety.domain.SafetyHotline;

public record HotlineView(Long id, String name, String phone, String serviceHours) {

    public static HotlineView from(SafetyHotline hotline) {
        return new HotlineView(hotline.getId(), hotline.getHotlineName(),
                hotline.getPhone(), hotline.getServiceHours());
    }
}
