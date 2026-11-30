package com.mimi.bamboobean.admin;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.fasterxml.jackson.databind.JsonNode;
import com.mimi.bamboobean.common.ApiException;
import com.mimi.bamboobean.config.WebConfig;
import com.mimi.bamboobean.loyalty.LoyaltyService;
import com.mimi.bamboobean.review.ReviewService;
import com.mimi.bamboobean.settings.SettingsService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;

@RestController
@RequestMapping("/api/v1/admin")
@Tag(name = "Admin - operations", description = "Dashboard, shipper, khach hang, danh gia, cau hinh, upload anh.")
@SecurityRequirement(name = "adminKey")
@SecurityRequirement(name = "bearerAuth")
public class AdminOpsController {

    private static final long MAX_UPLOAD_BYTES = 2L * 1024 * 1024;

    private final AdminOpsService ops;
    private final LoyaltyService loyalty;
    private final ReviewService reviews;
    private final SettingsService settings;
    private final WebConfig webConfig;

    public AdminOpsController(AdminOpsService ops, LoyaltyService loyalty, ReviewService reviews,
            SettingsService settings, WebConfig webConfig) {
        this.ops = ops;
        this.loyalty = loyalty;
        this.reviews = reviews;
        this.settings = settings;
        this.webConfig = webConfig;
    }

    @GetMapping("/dashboard")
    @Operation(summary = "Tong hop doanh thu / don / san pham (mac dinh 30 ngay gan nhat)")
    public Map<String, Object> dashboard(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return ops.dashboard(from, to);
    }

    // ----- shippers -----
    @GetMapping("/shippers")
    public List<Map<String, Object>> shippers() {
        return ops.shippers();
    }

    @GetMapping("/shippers/{id}")
    public Map<String, Object> shipper(@PathVariable UUID id) {
        return ops.shipper(id);
    }

    @PostMapping("/shippers")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> createShipper(@RequestBody JsonNode b) {
        return ops.createShipper(b);
    }

    @PatchMapping("/shippers/{id}")
    public Map<String, Object> patchShipper(@PathVariable UUID id, @RequestBody JsonNode b) {
        return ops.patchShipper(id, b);
    }

    @DeleteMapping("/shippers/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteShipper(@PathVariable UUID id) {
        ops.deleteShipper(id);
    }

    // ----- customers / reviews -----
    @GetMapping("/customers")
    public Map<String, Object> customers(@RequestParam(required = false) String q,
            @RequestParam(defaultValue = "1") int page, @RequestParam(defaultValue = "20") int size) {
        return ops.customers(q, page, size);
    }

    @GetMapping("/customers/{id}")
    public Map<String, Object> customer(@PathVariable UUID id) {
        return ops.customer(id, loyalty);
    }

    @GetMapping("/reviews")
    public Map<String, Object> reviews(@RequestParam(required = false) Integer stars,
            @RequestParam(defaultValue = "1") int page, @RequestParam(defaultValue = "20") int size) {
        return reviews.adminList(stars, page, size);
    }

    // ----- settings -----
    @GetMapping("/settings")
    public Map<String, Number> settings() {
        return settings.all();
    }

    @PutMapping("/settings")
    public Map<String, Number> updateSettings(@RequestBody Map<String, Object> body) {
        return settings.update(body);
    }

    // ----- upload -----
    @PostMapping(value = "/uploads", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Upload anh (jpg/png/webp, toi da 2MB)",
            description = "Kiem tra kich thuoc va magic bytes, ten file ngau nhien (khong dung ten goc). Tra ve {url}.")
    public Map<String, String> upload(@RequestParam("file") MultipartFile file) throws IOException {
        if (file == null || file.isEmpty()) {
            throw ApiException.badRequest("FILE_REQUIRED", "Thieu file anh.");
        }
        if (file.getSize() > MAX_UPLOAD_BYTES) {
            throw new ApiException(HttpStatus.PAYLOAD_TOO_LARGE, "FILE_TOO_LARGE", "Anh toi da 2MB.", null);
        }
        byte[] head = new byte[12];
        int read;
        try (InputStream in = file.getInputStream()) {
            read = in.readNBytes(head, 0, head.length);
        }
        String ext = detect(head, read);
        if (ext == null) {
            throw new ApiException(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "UNSUPPORTED_IMAGE_TYPE",
                    "Chi chap nhan anh jpg, png hoac webp hop le.", null);
        }
        Path dir = webConfig.uploadsRoot();
        Files.createDirectories(dir);
        Path target = dir.resolve(UUID.randomUUID().toString().replace("-", "") + "." + ext).normalize();
        if (!target.startsWith(dir)) {
            throw ApiException.badRequest("INVALID_PATH", "Duong dan khong hop le.");
        }
        try (InputStream in = file.getInputStream()) {
            Files.copy(in, target, StandardCopyOption.REPLACE_EXISTING);
        }
        return Map.of("url", "/uploads/" + target.getFileName());
    }

    /** Nhan dang dinh dang theo magic bytes; null neu khong phai jpg/png/webp. */
    static String detect(byte[] h, int n) {
        if (n >= 3 && (h[0] & 0xFF) == 0xFF && (h[1] & 0xFF) == 0xD8 && (h[2] & 0xFF) == 0xFF) {
            return "jpg";
        }
        if (n >= 8 && (h[0] & 0xFF) == 0x89 && h[1] == 'P' && h[2] == 'N' && h[3] == 'G' && h[4] == 0x0D
                && h[5] == 0x0A && h[6] == 0x1A && h[7] == 0x0A) {
            return "png";
        }
        if (n >= 12 && h[0] == 'R' && h[1] == 'I' && h[2] == 'F' && h[3] == 'F' && h[8] == 'W' && h[9] == 'E'
                && h[10] == 'B' && h[11] == 'P') {
            return "webp";
        }
        return null;
    }
}
