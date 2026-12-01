package com.mimi.futa.common;

import java.util.LinkedHashMap;
import java.util.Map;

/** Error with an HTTP status and a stable machine code, rendered as RFC 7807 + code. */
public class ApiException extends RuntimeException {
  public final int status;
  public final String code;
  public final String title;
  public final Map<String, Object> extra = new LinkedHashMap<>();

  public ApiException(int status, String code, String title, String detail) {
    super(detail);
    this.status = status;
    this.code = code;
    this.title = title;
  }

  public ApiException with(String k, Object v) {
    extra.put(k, v);
    return this;
  }

  public static ApiException bad(String code, String detail) {
    return new ApiException(400, code, "Bad request", detail);
  }

  public static ApiException unprocessable(String code, String detail) {
    return new ApiException(422, code, "Unprocessable request", detail);
  }

  public static ApiException notFound(String code, String detail) {
    return new ApiException(404, code, "Not found", detail);
  }

  public static ApiException conflict(String code, String detail) {
    return new ApiException(409, code, "Conflict", detail);
  }

  public static ApiException unauthorized(String detail) {
    return new ApiException(401, "UNAUTHORIZED", "Unauthorized", detail);
  }

  public static ApiException forbidden(String detail) {
    return new ApiException(403, "FORBIDDEN", "Forbidden", detail);
  }
}
