package com.island.community.tag.service;

import com.island.community.tag.dto.TagView;
import com.island.community.tag.repository.CommunityTagRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class TagService {

    private final CommunityTagRepository tagRepository;

    @Transactional(readOnly = true)
    public List<TagView> listActive() {
        return tagRepository.findAllByActiveTrueOrderByTagGroupAscSortNoAsc().stream()
                .map(TagView::from)
                .toList();
    }
}
