package com.island.user.dto;

import com.island.user.domain.AppUser;

public record UserView(Long id, String userNo, String nickname, String bio, String avatarUrl,
                       int profileVisibility, int albumVisibility) {

    public static UserView from(AppUser user) {
        return new UserView(user.getId(), user.getUserNo(), user.getNickname(), user.getBio(),
                user.getAvatarUrl(), user.getProfileVisibility(), user.getAlbumVisibility());
    }
}
