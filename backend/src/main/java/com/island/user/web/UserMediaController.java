package com.island.user.web;

import com.island.common.api.ApiResponse;
import com.island.common.auth.CurrentUser;
import com.island.user.dto.UserMediaViews.PrivacyView;
import com.island.user.dto.UserMediaViews.UpdatePrivacyRequest;
import com.island.user.dto.UserMediaViews.UserPhotoItem;
import com.island.user.dto.UserMediaViews.UserPhotosView;
import com.island.user.dto.UserView;
import com.island.user.service.UserMediaService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.time.Duration;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserMediaController {

    private final UserMediaService mediaService;

    @PostMapping(value = "/me/avatar", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<UserView> uploadAvatar(@CurrentUser Long userId,
                                              @RequestPart("file") MultipartFile file) {
        return ApiResponse.ok(mediaService.uploadAvatar(userId, file));
    }

    @DeleteMapping("/me/avatar")
    public ApiResponse<Void> deleteAvatar(@CurrentUser Long userId) {
        mediaService.deleteAvatar(userId);
        return ApiResponse.ok();
    }

    /** 头像公开，直接给 img 用；文件名随机且不可枚举。 */
    @GetMapping("/avatar/{fileName:.+}")
    public ResponseEntity<byte[]> avatar(@PathVariable String fileName) {
        UserMediaService.AvatarFile file = mediaService.loadAvatar(fileName);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(file.contentType()))
                .cacheControl(CacheControl.maxAge(Duration.ofDays(7)).cachePublic())
                .contentLength(file.data().length)
                .body(file.data());
    }

    @PostMapping(value = "/me/photos", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<UserPhotoItem> uploadPhoto(@CurrentUser Long userId,
                                                  @RequestPart("file") MultipartFile file) {
        return ApiResponse.ok(mediaService.uploadPhoto(userId, file));
    }

    @GetMapping("/{userNo}/photos")
    public ApiResponse<UserPhotosView> photos(@CurrentUser Long userId,
                                              @PathVariable String userNo) {
        return ApiResponse.ok(mediaService.photos(userId, userNo));
    }

    @GetMapping("/{userNo}/photos/{photoId}/file")
    public ResponseEntity<byte[]> photoFile(@CurrentUser Long userId, @PathVariable String userNo,
                                            @PathVariable Long photoId) {
        UserMediaService.PhotoFile file = mediaService.loadPhoto(userId, userNo, photoId);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(file.contentType()))
                .cacheControl(CacheControl.maxAge(Duration.ofMinutes(5)).cachePrivate())
                .contentLength(file.data().length)
                .body(file.data());
    }

    @DeleteMapping("/me/photos/{photoId}")
    public ApiResponse<Void> deletePhoto(@CurrentUser Long userId, @PathVariable Long photoId) {
        mediaService.deletePhoto(userId, photoId);
        return ApiResponse.ok();
    }

    @PutMapping("/me/privacy")
    public ApiResponse<PrivacyView> updatePrivacy(@CurrentUser Long userId,
                                                  @Valid @RequestBody UpdatePrivacyRequest request) {
        return ApiResponse.ok(mediaService.updatePrivacy(userId, request));
    }
}
