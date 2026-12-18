package com.reloop.repository;

import com.reloop.entity.Enums.ConditionGrade;
import com.reloop.entity.Enums.ListingStatus;
import com.reloop.entity.MaterialListing;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Subquery;
import com.reloop.entity.UserProfile;
import org.springframework.data.jpa.domain.Specification;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

/** Builds the dynamic query behind the Browse Materials page. */
public final class ListingSpecifications {

    private ListingSpecifications() {
    }

    public static Specification<MaterialListing> publicSearch(String q, Long categoryId, ConditionGrade condition,
                                                              String location, BigDecimal minQuantity,
                                                              boolean availableOnly, boolean relevance, Long excludeSupplierId, String excludeOrganizationName) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("status"), ListingStatus.ACTIVE));
            if (excludeSupplierId != null) {
                predicates.add(cb.notEqual(root.get("supplier").get("id"), excludeSupplierId));
            }
            if (excludeOrganizationName != null && !excludeOrganizationName.isBlank()) {
                Subquery<Long> sameOrganization = query.subquery(Long.class);
                var profile = sameOrganization.from(UserProfile.class);
                sameOrganization.select(profile.get("id")).where(
                        cb.equal(profile.get("user").get("id"), root.get("supplier").get("id")),
                        cb.equal(cb.lower(cb.trim(profile.get("organizationName"))), excludeOrganizationName.trim().toLowerCase()));
                predicates.add(cb.not(cb.exists(sameOrganization)));
            }

            String term = q == null ? "" : q.trim().toLowerCase();
            if (!term.isEmpty()) {
                String like = "%" + term + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("name")), like),
                        cb.like(cb.lower(root.get("description")), like)));
            }
            if (categoryId != null) {
                predicates.add(cb.equal(root.get("category").get("id"), categoryId));
            }
            if (condition != null) {
                predicates.add(cb.equal(root.get("conditionGrade"), condition));
            }
            if (location != null && !location.isBlank()) {
                predicates.add(cb.like(cb.lower(root.get("location")), "%" + location.trim().toLowerCase() + "%"));
            }
            if (minQuantity != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.<BigDecimal>get("availableQuantity"), minQuantity));
            }
            if (availableOnly) {
                predicates.add(cb.greaterThan(root.<BigDecimal>get("availableQuantity"), BigDecimal.ZERO));
            }

            boolean dataQuery = query.getResultType() != Long.class && query.getResultType() != long.class;
            if (relevance && !term.isEmpty() && dataQuery) {
                // Names starting with the search term rank first, then newest.
                query.orderBy(
                        cb.asc(cb.selectCase()
                                .when(cb.like(cb.lower(root.get("name")), term + "%"), 0)
                                .otherwise(1)),
                        cb.desc(root.get("createdAt")));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
