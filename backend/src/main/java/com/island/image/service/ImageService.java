package com.island.image.service;

import com.island.common.api.ApiException;
import com.island.common.api.ErrorCode;
import com.island.common.api.Items;
import com.island.image.domain.AppImage;
import com.island.image.dto.ImageContent;
import com.island.image.dto.ImageItem;
import com.island.image.repository.AppImageRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Locale;

@Service
public class ImageService {

    private static final String URL_PREFIX = "/api/images/";

    private final AppImageRepository imageRepository;
    private final Path imageRoot;

    public ImageService(AppImageRepository imageRepository,
                        @Value("${app.image-dir:uploads/images}") String imageDir) {
        this.imageRepository = imageRepository;
        this.imageRoot = Paths.get(imageDir).toAbsolutePath().normalize();
    }

    @Transactional(readOnly = true)
    public Items<ImageItem> list() {
        return Items.of(imageRepository.findEnabled().stream()
                .map(image -> new ImageItem(image.getImageKey(), image.getSceneCode(),
                        URL_PREFIX + image.getImageKey(), image.getTitle()))
                .toList());
    }

    @Transactional(readOnly = true)
    public ImageContent load(String key) {
        AppImage image = imageRepository.findFirstEnabledByKey(key)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "图片不存在"));
        Path file = resolveUnderRoot(image.getFileName());
        if (!Files.isRegularFile(file)) {
            throw new ApiException(ErrorCode.NOT_FOUND, "图片不存在");
        }
        try {
            return new ImageContent(Files.readAllBytes(file), contentType(image.getFileName()));
        } catch (IOException e) {
            throw new ApiException(ErrorCode.NOT_FOUND, "图片不存在");
        }
    }

    /**
     * 库里的 file_name 只允许是图片根目录下的单个文件；即使被写成 ../ 或绝对路径也读不到目录外。
     */
    private Path resolveUnderRoot(String fileName) {
        if (fileName == null || fileName.isBlank()) {
            throw new ApiException(ErrorCode.NOT_FOUND, "图片不存在");
        }
        Path candidate = imageRoot.resolve(fileName).normalize();
        Path parent = candidate.getParent();
        if (parent == null || !parent.equals(imageRoot)) {
            throw new ApiException(ErrorCode.NOT_FOUND, "图片不存在");
        }
        return candidate;
    }

    private String contentType(String fileName) {
        String lower = fileName.toLowerCase(Locale.ROOT);
        if (lower.endsWith(".png")) {
            return "image/png";
        }
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) {
            return "image/jpeg";
        }
        return "application/octet-stream";
    }
}
