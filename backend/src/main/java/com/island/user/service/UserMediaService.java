package com.island.user.service;

import com.island.common.api.ApiException;
import com.island.common.api.ErrorCode;
import com.island.common.support.Times;
import com.island.user.domain.AppUser;
import com.island.user.domain.UserPhoto;
import com.island.user.dto.UserMediaViews.PrivacyView;
import com.island.user.dto.UserMediaViews.UpdatePrivacyRequest;
import com.island.user.dto.UserMediaViews.UserPhotoItem;
import com.island.user.dto.UserMediaViews.UserPhotosView;
import com.island.user.dto.UserView;
import com.island.user.repository.AppUserRepository;
import com.island.user.repository.UserPhotoRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * 用户头像 / 相册 / 隐私。
 * 文件存本地磁盘（默认 backend/uploads/user/avatar、.../album），数据库只存文件名和隐私档位。
 * 头像公开可读；相册照片必须经过「本人或（主页公开且相册公开）」的权限判断。
 */
@Service
public class UserMediaService {

    public static final int PUBLIC = 0;
    public static final int PRIVATE = 1;

    private static final long AVATAR_MAX_BYTES = 2L * 1024 * 1024;
    private static final long PHOTO_MAX_BYTES = 8L * 1024 * 1024;
    private static final int MAX_PHOTOS = 60;
    private static final Pattern AVATAR_FILE = Pattern.compile("^[0-9]+-[a-f0-9]{32}\\.(jpg|png|webp)$");
    private static final Pattern PHOTO_FILE = Pattern.compile("^[a-f0-9]{32}\\.(jpg|png|webp)$");

    private final AppUserRepository userRepository;
    private final UserPhotoRepository photoRepository;
    private final RegisteredUserGuard registeredUserGuard;
    private final Path root;

    public UserMediaService(AppUserRepository userRepository, UserPhotoRepository photoRepository,
                            RegisteredUserGuard registeredUserGuard,
                            @Value("${app.user-media-dir:uploads/user}") String mediaDir) {
        this.userRepository = userRepository;
        this.photoRepository = photoRepository;
        this.registeredUserGuard = registeredUserGuard;
        this.root = Paths.get(mediaDir).toAbsolutePath().normalize();
    }

    @Transactional
    public UserView uploadAvatar(Long userId, MultipartFile file) {
        registeredUserGuard.requireRegistered(userId, "登录后才能换头像");
        AppUser user = requireUser(userId);
        ImagePayload image = readImage(file, AVATAR_MAX_BYTES, "头像");
        String fileName = userId + "-" + UUID.randomUUID().toString().replace("-", "") + image.extension();
        write("avatar", fileName, image.bytes());
        deleteOldAvatar(user.getAvatarUrl());
        user.setAvatarUrl(avatarUrl(fileName));
        userRepository.save(user);
        return UserView.from(user);
    }

    @Transactional
    public void deleteAvatar(Long userId) {
        registeredUserGuard.requireRegistered(userId, "登录后才能操作头像");
        AppUser user = requireUser(userId);
        deleteOldAvatar(user.getAvatarUrl());
        user.setAvatarUrl(null);
        userRepository.save(user);
    }

    @Transactional(readOnly = true)
    public AvatarFile loadAvatar(String fileName) {
        String name = fileName == null ? "" : fileName.trim();
        if (!AVATAR_FILE.matcher(name).matches()) {
            throw new ApiException(ErrorCode.NOT_FOUND, "头像不存在");
        }
        return new AvatarFile(read("avatar", name), contentType(name));
    }

    @Transactional
    public UserPhotoItem uploadPhoto(Long userId, MultipartFile file) {
        registeredUserGuard.requireRegistered(userId, "登录后才能上传照片");
        requireUser(userId);
        if (photoRepository.countByUserIdAndDeletedAtIsNull(userId) >= MAX_PHOTOS) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "相册最多放 " + MAX_PHOTOS + " 张照片");
        }
        ImagePayload image = readImage(file, PHOTO_MAX_BYTES, "照片");
        String fileName = UUID.randomUUID().toString().replace("-", "") + image.extension();
        write("album", fileName, image.bytes());
        UserPhoto photo = new UserPhoto(userId, fileName, contentType(fileName));
        photoRepository.save(photo);
        return toItem(photo, requireUser(userId));
    }

    @Transactional(readOnly = true)
    public UserPhotosView photos(Long viewerId, String userNo) {
        AppUser user = requireUserByNo(userNo);
        boolean isSelf = viewerId != null && viewerId.equals(user.getId());
        boolean visible = albumVisible(viewerId, user);
        if (!visible) {
            return new UserPhotosView(false, isSelf, List.of());
        }
        List<UserPhotoItem> items = photoRepository
                .findByUserIdAndDeletedAtIsNullOrderByIdDesc(user.getId()).stream()
                .map(photo -> toItem(photo, user))
                .toList();
        return new UserPhotosView(true, isSelf, items);
    }

    @Transactional
    public void deletePhoto(Long userId, Long photoId) {
        registeredUserGuard.requireRegistered(userId, "登录后才能管理相册");
        UserPhoto photo = photoRepository.findByIdAndUserIdAndDeletedAtIsNull(photoId, userId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "照片不存在"));
        photo.setDeletedAt(Times.now());
        photoRepository.save(photo);
        delete("album", photo.getFileName());
    }

    @Transactional(readOnly = true)
    public PhotoFile loadPhoto(Long viewerId, String userNo, Long photoId) {
        AppUser user = requireUserByNo(userNo);
        if (!albumVisible(viewerId, user)) {
            throw new ApiException(ErrorCode.NOT_FOUND, "照片不存在");
        }
        UserPhoto photo = photoRepository.findByIdAndDeletedAtIsNull(photoId)
                .filter(item -> item.getUserId().equals(user.getId()))
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "照片不存在"));
        return new PhotoFile(read("album", photo.getFileName()), photo.getContentType());
    }

    @Transactional
    public PrivacyView updatePrivacy(Long userId, UpdatePrivacyRequest request) {
        registeredUserGuard.requireRegistered(userId, "登录后才能改隐私设置");
        AppUser user = requireUser(userId);
        if (request.profileVisibility() != null) {
            user.setProfileVisibility(request.profileVisibility());
        }
        if (request.albumVisibility() != null) {
            user.setAlbumVisibility(request.albumVisibility());
        }
        userRepository.save(user);
        return new PrivacyView(user.getProfileVisibility(), user.getAlbumVisibility());
    }

    /** 访客能不能看主页资料区：本人或主页公开。 */
    public static boolean profileVisible(Long viewerId, AppUser user) {
        return viewerId != null && viewerId.equals(user.getId()) || user.getProfileVisibility() == PUBLIC;
    }

    /** 访客能不能看相册：本人，且（主页公开 + 相册公开）。 */
    public static boolean albumVisible(Long viewerId, AppUser user) {
        if (viewerId != null && viewerId.equals(user.getId())) {
            return true;
        }
        return user.getProfileVisibility() == PUBLIC && user.getAlbumVisibility() == PUBLIC;
    }

    private UserPhotoItem toItem(UserPhoto photo, AppUser owner) {
        return new UserPhotoItem(photo.getId(),
                "/api/users/" + owner.getUserNo() + "/photos/" + photo.getId() + "/file",
                Times.toOffset(photo.getCreatedAt()));
    }

    private AppUser requireUser(Long userId) {
        return userRepository.findById(userId)
                .filter(user -> !user.isDeleted())
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "用户不存在"));
    }

    private AppUser requireUserByNo(String userNo) {
        String no = userNo == null ? "" : userNo.trim();
        return userRepository.findByUserNoAndDeletedAtIsNull(no)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "岛民不存在"));
    }

    private ImagePayload readImage(MultipartFile file, long maxBytes, String label) {
        if (file == null || file.isEmpty()) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "还没选好" + label);
        }
        if (file.getSize() > maxBytes) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED,
                    label + "太大了（上限 " + (maxBytes / 1024 / 1024) + "MB）");
        }
        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException e) {
            throw new ApiException(ErrorCode.SERVER_ERROR, "图片读取失败");
        }
        String extension = detectExtension(bytes);
        if (extension == null) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "只支持 JPG / PNG / WebP 图片");
        }
        return new ImagePayload(bytes, extension);
    }

    private String detectExtension(byte[] bytes) {
        if (bytes.length >= 3 && (bytes[0] & 0xFF) == 0xFF && (bytes[1] & 0xFF) == 0xD8
                && (bytes[2] & 0xFF) == 0xFF) {
            return ".jpg";
        }
        if (bytes.length >= 8 && (bytes[0] & 0xFF) == 0x89 && bytes[1] == 'P' && bytes[2] == 'N'
                && bytes[3] == 'G') {
            return ".png";
        }
        if (bytes.length >= 12 && bytes[0] == 'R' && bytes[1] == 'I' && bytes[2] == 'F'
                && bytes[3] == 'F' && bytes[8] == 'W' && bytes[9] == 'E' && bytes[10] == 'B'
                && bytes[11] == 'P') {
            return ".webp";
        }
        return null;
    }

    private void write(String dir, String fileName, byte[] bytes) {
        Path target = resolve(dir, fileName);
        try {
            Files.createDirectories(target.getParent());
            Files.write(target, bytes);
        } catch (IOException e) {
            throw new ApiException(ErrorCode.SERVER_ERROR, "图片保存失败");
        }
    }

    private byte[] read(String dir, String fileName) {
        Path file = resolve(dir, fileName);
        if (!Files.isRegularFile(file)) {
            throw new ApiException(ErrorCode.NOT_FOUND, "图片不存在");
        }
        try {
            return Files.readAllBytes(file);
        } catch (IOException e) {
            throw new ApiException(ErrorCode.NOT_FOUND, "图片不存在");
        }
    }

    private void delete(String dir, String fileName) {
        Path file = resolve(dir, fileName);
        try {
            Files.deleteIfExists(file);
        } catch (IOException e) {
            // 文件删不掉不影响数据正确性，留日志即可（这里不引 logger，直接忽略）
        }
    }

    private Path resolve(String dir, String fileName) {
        Path base = root.resolve(dir).normalize();
        Path file = base.resolve(fileName).normalize();
        if (!file.getParent().equals(base)) {
            throw new ApiException(ErrorCode.NOT_FOUND, "图片不存在");
        }
        return file;
    }

    private void deleteOldAvatar(String avatarUrl) {
        if (avatarUrl == null || avatarUrl.isBlank()) {
            return;
        }
        int slash = avatarUrl.lastIndexOf('/');
        String fileName = slash < 0 ? avatarUrl : avatarUrl.substring(slash + 1);
        if (AVATAR_FILE.matcher(fileName).matches()) {
            delete("avatar", fileName);
        }
    }

    private String avatarUrl(String fileName) {
        return "/api/users/avatar/" + fileName;
    }

    private String contentType(String fileName) {
        String lower = fileName.toLowerCase();
        if (lower.endsWith(".png")) {
            return "image/png";
        }
        if (lower.endsWith(".webp")) {
            return "image/webp";
        }
        return "image/jpeg";
    }

    public record AvatarFile(byte[] data, String contentType) {
    }

    public record PhotoFile(byte[] data, String contentType) {
    }

    private record ImagePayload(byte[] bytes, String extension) {
    }
}
