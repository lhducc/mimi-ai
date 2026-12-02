package com.sandbox.cinema.movie;

import com.sandbox.cinema.common.ApiException;
import java.time.LocalDate;
import java.time.Period;
import java.util.Collection;
import org.springframework.stereotype.Service;

/**
 * F-008 / SD-08: Vietnamese film age classification policy (Cinema Law 2022 / Circular 05/2023/TT-BVHTTDL).
 * Ratings: P (general), K (under 13 with guardian), T13 (13+), T16 (16+), T18 (18+), C (prohibited).
 */
@Service
public class MovieAgeRestrictionPolicy {

    public record Evaluation(boolean childOnlyWarning, boolean requiresCounterVerification) {}

    public int minimumAge(String ageRating) {
        if (ageRating == null) return 0;
        return switch (ageRating.trim().toUpperCase()) {
            case "T13" -> 13;
            case "T16" -> 16;
            case "T18" -> 18;
            default -> 0;
        };
    }

    public void requireAllowedForSale(String ageRating) {
        if ("C".equalsIgnoreCase(ageRating == null ? "" : ageRating.trim())) {
            throw ApiException.badRequest("MOVIE_PROHIBITED_C", "Phim phân loại C không được phép kinh doanh, phổ biến");
        }
    }

    /** Validates a single ticket type against the movie's age classification (and optional viewer DOB on screening date). */
    public void validateTicketType(String ageRating, String ticketType, LocalDate viewerDob, LocalDate screeningDate) {
        requireAllowedForSale(ageRating);
        String rating = ageRating == null ? "P" : ageRating.trim().toUpperCase();
        String type = ticketType == null ? "ADULT" : ticketType.trim().toUpperCase();
        int minAge = minimumAge(rating);
        if (minAge >= 13 && "CHILD".equals(type)) {
            throw ApiException.badRequest("AGE_RESTRICTION_VIOLATION",
                    "Phim phân loại " + rating + " yêu cầu khán giả từ " + minAge + " tuổi trở lên, không thể chọn vé trẻ em (CHILD)");
        }
        if (viewerDob != null && screeningDate != null && minAge > 0) {
            int age = Period.between(viewerDob, screeningDate).getYears();
            if (age < minAge) {
                throw ApiException.badRequest("AGE_RESTRICTION_VIOLATION",
                        "Khán giả chưa đủ " + minAge + " tuổi tại ngày chiếu cho phim phân loại " + rating);
            }
        }
    }

    /** Evaluates the full set of ticket types in a booking (enforces K guardian rule and flags child-only P bookings). */
    public Evaluation evaluateBookingTickets(String ageRating, Collection<String> ticketTypes) {
        requireAllowedForSale(ageRating);
        if (ticketTypes == null || ticketTypes.isEmpty()) return new Evaluation(false, false);
        String rating = ageRating == null ? "P" : ageRating.trim().toUpperCase();
        boolean allChild = true;
        boolean hasAdultOrSenior = false;
        for (String t : ticketTypes) {
            validateTicketType(rating, t, null, null);
            String u = t == null ? "ADULT" : t.trim().toUpperCase();
            if (!"CHILD".equals(u)) allChild = false;
            if ("ADULT".equals(u) || "SENIOR".equals(u)) hasAdultOrSenior = true;
        }
        if (allChild) {
            if ("K".equals(rating) && !hasAdultOrSenior) {
                throw ApiException.badRequest("GUARDIAN_REQUIRED_FOR_K",
                        "Phim phân loại K yêu cầu có người lớn/giám hộ đi kèm đối với khán giả dưới 13 tuổi");
            }
            // P-rated child-only booking: allowed with explicit warning & counter verification flag.
            return new Evaluation(true, true);
        }
        return new Evaluation(false, false);
    }
}
