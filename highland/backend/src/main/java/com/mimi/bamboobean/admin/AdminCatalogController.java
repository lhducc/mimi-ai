package com.mimi.bamboobean.admin;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.fasterxml.jackson.databind.JsonNode;
import com.mimi.bamboobean.catalog.PromotionService.PromotionDto;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;

/** CRUD admin cho danh muc, mon, nhom tuy chon, cua hang, khuyen mai. PATCH nhan tung truong (body JSON). */
@RestController
@RequestMapping("/api/v1/admin")
@Tag(name = "Admin - catalog", description = "CRUD danh muc / mon / nhom tuy chon / cua hang / khuyen mai. "
        + "Xoa muc dang duoc tham chieu tra 409 IN_USE.")
@SecurityRequirement(name = "adminKey")
@SecurityRequirement(name = "bearerAuth")
public class AdminCatalogController {

    private final AdminCatalogService svc;

    public AdminCatalogController(AdminCatalogService svc) {
        this.svc = svc;
    }

    // ----- categories -----
    @GetMapping("/categories")
    public List<Map<String, Object>> categories() {
        return svc.listCategories();
    }

    @GetMapping("/categories/{id}")
    public Map<String, Object> category(@PathVariable String id) {
        return svc.getCategory(id);
    }

    @PostMapping("/categories")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> createCategory(@RequestBody JsonNode b) {
        return svc.createCategory(b);
    }

    @PatchMapping("/categories/{id}")
    public Map<String, Object> patchCategory(@PathVariable String id, @RequestBody JsonNode b) {
        return svc.patchCategory(id, b);
    }

    @DeleteMapping("/categories/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteCategory(@PathVariable String id) {
        svc.deleteCategory(id);
    }

    // ----- products -----
    @GetMapping("/products")
    public List<Map<String, Object>> products() {
        return svc.listProducts();
    }

    @GetMapping("/products/{id}")
    public Map<String, Object> product(@PathVariable String id) {
        return svc.getProduct(id);
    }

    @PostMapping("/products")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> createProduct(@RequestBody JsonNode b) {
        return svc.createProduct(b);
    }

    @PatchMapping("/products/{id}")
    public Map<String, Object> patchProduct(@PathVariable String id, @RequestBody JsonNode b) {
        return svc.patchProduct(id, b);
    }

    @DeleteMapping("/products/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteProduct(@PathVariable String id) {
        svc.deleteProduct(id);
    }

    // ----- option groups -----
    @GetMapping("/option-groups")
    public List<Map<String, Object>> groups() {
        return svc.listGroups();
    }

    @GetMapping("/option-groups/{id}")
    public Map<String, Object> group(@PathVariable String id) {
        return svc.getGroup(id);
    }

    @PostMapping("/option-groups")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> createGroup(@RequestBody JsonNode b) {
        return svc.createGroup(b);
    }

    @PatchMapping("/option-groups/{id}")
    public Map<String, Object> patchGroup(@PathVariable String id, @RequestBody JsonNode b) {
        return svc.patchGroup(id, b);
    }

    @DeleteMapping("/option-groups/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteGroup(@PathVariable String id) {
        svc.deleteGroup(id);
    }

    // ----- stores -----
    @GetMapping("/stores")
    public List<Map<String, Object>> stores() {
        return svc.listStores();
    }

    @GetMapping("/stores/{id}")
    public Map<String, Object> store(@PathVariable String id) {
        return svc.getStore(id);
    }

    @PostMapping("/stores")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> createStore(@RequestBody JsonNode b) {
        return svc.createStore(b);
    }

    @PatchMapping("/stores/{id}")
    public Map<String, Object> patchStore(@PathVariable String id, @RequestBody JsonNode b) {
        return svc.patchStore(id, b);
    }

    @DeleteMapping("/stores/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteStore(@PathVariable String id) {
        svc.deleteStore(id);
    }

    // ----- promotions -----
    @GetMapping("/promotions")
    public List<PromotionDto> promotions() {
        return svc.listPromotions();
    }

    @GetMapping("/promotions/{code}")
    public PromotionDto promotion(@PathVariable String code) {
        return svc.getPromotion(code);
    }

    @PostMapping("/promotions")
    @ResponseStatus(HttpStatus.CREATED)
    public PromotionDto createPromotion(@RequestBody JsonNode b) {
        return svc.createPromotion(b);
    }

    @PatchMapping("/promotions/{code}")
    public PromotionDto patchPromotion(@PathVariable String code, @RequestBody JsonNode b) {
        return svc.patchPromotion(code, b);
    }

    @DeleteMapping("/promotions/{code}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deletePromotion(@PathVariable String code) {
        svc.deletePromotion(code);
    }
}
