package com.island.community.bay.dto;

import java.util.List;

public record BayStateView(int count, List<BayLightView> lights, BayBreathView breath) {
}
