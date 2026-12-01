package com.sandbox.cinema.concession;

import com.sandbox.cinema.common.ApiException;
import com.sandbox.cinema.common.AuditService;
import com.sandbox.cinema.security.AppPrincipal;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
public class ConcessionController {
    public record ConcessionResponse(Long id, String name, String category, String description, int price, boolean available) {
        static ConcessionResponse of(Concession c) {
            return new ConcessionResponse(c.getId(), c.getName(), c.getCategory().name(), c.getDescription(), c.getPrice(), c.isAvailable());
        }
    }
    public record ConcessionRequest(@NotBlank @Size(max = 120) String name, @NotNull Concession.Category category,
                                    @Size(max = 255) String description, @NotNull @Min(0) @Max(5_000_000) Integer price,
                                    @NotNull Boolean available) {}

    private final ConcessionRepository repo;
    private final AuditService audit;

    public ConcessionController(ConcessionRepository repo, AuditService audit) { this.repo = repo; this.audit = audit; }

    @GetMapping("/api/concessions")
    public List<ConcessionResponse> list() { return repo.findByAvailableTrueOrderByCategoryAscIdAsc().stream().map(ConcessionResponse::of).toList(); }

    @GetMapping("/api/admin/concessions")
    public List<ConcessionResponse> adminList() { return repo.findAllByOrderByCategoryAscIdAsc().stream().map(ConcessionResponse::of).toList(); }

    @PostMapping("/api/admin/concessions")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public ConcessionResponse create(@Valid @RequestBody ConcessionRequest r, @AuthenticationPrincipal AppPrincipal p) {
        Concession c = new Concession();
        apply(c, r);
        c = repo.save(c);
        audit.record(p.id(), "CONCESSION_CREATE", "concession", c.getId(), c.getName());
        return ConcessionResponse.of(c);
    }

    @PutMapping("/api/admin/concessions/{id}")
    @Transactional
    public ConcessionResponse update(@PathVariable Long id, @Valid @RequestBody ConcessionRequest r, @AuthenticationPrincipal AppPrincipal p) {
        Concession c = repo.findById(id).orElseThrow(() -> ApiException.notFound("Sản phẩm"));
        apply(c, r);
        audit.record(p.id(), "CONCESSION_UPDATE", "concession", id, c.getName() + " price=" + c.getPrice());
        return ConcessionResponse.of(c);
    }

    private static void apply(Concession c, ConcessionRequest r) {
        c.setName(r.name().trim()); c.setCategory(r.category()); c.setDescription(r.description());
        c.setPrice(r.price()); c.setAvailable(r.available());
    }
}
