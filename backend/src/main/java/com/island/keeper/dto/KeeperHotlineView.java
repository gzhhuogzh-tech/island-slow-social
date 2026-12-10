package com.island.keeper.dto;

import com.island.safety.domain.SafetyHotline;

public record KeeperHotlineView(String name, String phone, String serviceHours) {

    public static KeeperHotlineView from(SafetyHotline hotline) {
        return hotline == null ? null
                : new KeeperHotlineView(hotline.getHotlineName(), hotline.getPhone(),
                hotline.getServiceHours());
    }
}
