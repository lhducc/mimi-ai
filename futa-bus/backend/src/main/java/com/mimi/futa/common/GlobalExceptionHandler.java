package com.mimi.futa.common;

import jakarta.servlet.http.HttpServletRequest;
import java.net.URI;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

@RestControllerAdvice
public class GlobalExceptionHandler {
  private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

  private ResponseEntity<ProblemDetail> build(int status, String code, String title, String detail, HttpServletRequest req) {
    ProblemDetail pd = ProblemDetail.forStatusAndDetail(HttpStatus.valueOf(status), detail);
    pd.setTitle(title);
    pd.setInstance(URI.create(req.getRequestURI()));
    pd.setProperty("code", code);
    pd.setProperty("request_id", req.getHeader("X-Request-Id") != null ? req.getHeader("X-Request-Id") : UUID.randomUUID().toString());
    return ResponseEntity.status(status).contentType(org.springframework.http.MediaType.APPLICATION_PROBLEM_JSON).body(pd);
  }

  @ExceptionHandler(ApiException.class)
  public ResponseEntity<ProblemDetail> api(ApiException e, HttpServletRequest req) {
    ResponseEntity<ProblemDetail> r = build(e.status, e.code, e.title, e.getMessage(), req);
    e.extra.forEach((k, v) -> r.getBody().setProperty(k, v));
    return r;
  }

  @ExceptionHandler({HttpMessageNotReadableException.class, MethodArgumentTypeMismatchException.class,
      MissingServletRequestParameterException.class, IllegalArgumentException.class})
  public ResponseEntity<ProblemDetail> badRequest(Exception e, HttpServletRequest req) {
    return build(400, "BAD_REQUEST", "Bad request", e.getMessage(), req);
  }

  @ExceptionHandler(org.springframework.dao.DataIntegrityViolationException.class)
  public ResponseEntity<ProblemDetail> integrity(Exception e, HttpServletRequest req) {
    log.warn("Data integrity: {}", e.getMessage());
    return build(400, "VALIDATION_ERROR", "Bad request", "Dữ liệu thiếu, sai định dạng hoặc bị trùng.", req);
  }

  @ExceptionHandler(MaxUploadSizeExceededException.class)
  public ResponseEntity<ProblemDetail> tooBig(Exception e, HttpServletRequest req) {
    return build(413, "FILE_TOO_LARGE", "Payload too large", "Tệp quá lớn (tối đa 5 MB).", req);
  }

  @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
  public ResponseEntity<ProblemDetail> method(Exception e, HttpServletRequest req) {
    return build(405, "METHOD_NOT_ALLOWED", "Method not allowed", e.getMessage(), req);
  }

  @ExceptionHandler(NoResourceFoundException.class)
  public ResponseEntity<ProblemDetail> noResource(Exception e, HttpServletRequest req) {
    return build(404, "NOT_FOUND", "Not found", "Không tìm thấy " + req.getRequestURI(), req);
  }

  @ExceptionHandler(Exception.class)
  public ResponseEntity<ProblemDetail> other(Exception e, HttpServletRequest req) {
    log.error("Unhandled error on {} {}", req.getMethod(), req.getRequestURI(), e);
    return build(500, "INTERNAL_ERROR", "Internal error", "Lỗi hệ thống, thử lại sau.", req);
  }
}
