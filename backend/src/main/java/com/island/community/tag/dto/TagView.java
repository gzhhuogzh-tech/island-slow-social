package com.island.community.tag.dto;

import com.island.community.tag.domain.CommunityTag;
import com.island.community.tag.domain.TagGroup;

public record TagView(Long id, String code, String name, int group) {

    public static TagView from(CommunityTag tag) {
        TagGroup group = tag.getTagGroup();
        return new TagView(tag.getId(), tag.getTagCode(), tag.getTagName(), group == null ? 0 : group.code());
    }
}
