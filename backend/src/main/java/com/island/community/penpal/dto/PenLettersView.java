package com.island.community.penpal.dto;

import java.util.List;

public record PenLettersView(List<PenLetterView> items, long onTheWay) {
}
