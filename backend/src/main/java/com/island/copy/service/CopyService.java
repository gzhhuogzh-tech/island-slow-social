package com.island.copy.service;

import com.island.common.api.ApiException;
import com.island.common.api.ErrorCode;
import com.island.common.api.Items;
import com.island.copy.domain.AppCopy;
import com.island.copy.dto.CopyItem;
import com.island.copy.repository.AppCopyRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class CopyService {

    private final AppCopyRepository copyRepository;

    @Transactional(readOnly = true)
    public Items<CopyItem> list() {
        return Items.of(copyRepository.findEnabled().stream()
                .map(CopyService::toItem)
                .toList());
    }

    @Transactional(readOnly = true)
    public CopyItem get(String key) {
        return copyRepository.findEnabledByKey(key)
                .map(CopyService::toItem)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "文案不存在"));
    }

    private static CopyItem toItem(AppCopy copy) {
        return new CopyItem(copy.getCopyKey(), copy.getContent());
    }
}
