package com.island.common.api;

import org.springframework.http.HttpStatus;

public enum ErrorCode {

    VALIDATION_FAILED(40001, "参数校验失败", HttpStatus.BAD_REQUEST),
    UNAUTHORIZED(40101, "登录已失效", HttpStatus.UNAUTHORIZED),
    FORBIDDEN(40301, "无权限", HttpStatus.FORBIDDEN),
    NOT_FOUND(40401, "资源不存在", HttpStatus.NOT_FOUND),
    CONFLICT(40901, "状态冲突", HttpStatus.CONFLICT),
    RATE_LIMITED(42901, "频率限制", HttpStatus.TOO_MANY_REQUESTS),
    SERVER_ERROR(50000, "服务端异常", HttpStatus.INTERNAL_SERVER_ERROR);

    private final int code;
    private final String defaultMessage;
    private final HttpStatus httpStatus;

    ErrorCode(int code, String defaultMessage, HttpStatus httpStatus) {
        this.code = code;
        this.defaultMessage = defaultMessage;
        this.httpStatus = httpStatus;
    }

    public int code() {
        return code;
    }

    public String defaultMessage() {
        return defaultMessage;
    }

    public HttpStatus httpStatus() {
        return httpStatus;
    }
}
