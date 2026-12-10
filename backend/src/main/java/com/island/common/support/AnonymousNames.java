package com.island.common.support;

/**
 * 匿名内容的对外作者名。匿名是产品承诺，任何出参都不能回真实昵称。
 */
public final class AnonymousNames {

    public static final String ANONYMOUS_AUTHOR_ALIAS = "匿名岛民";

    private AnonymousNames() {
    }

    public static String maskIfAnonymous(Boolean anonymous, String alias) {
        return Boolean.TRUE.equals(anonymous) ? ANONYMOUS_AUTHOR_ALIAS : alias;
    }
}
