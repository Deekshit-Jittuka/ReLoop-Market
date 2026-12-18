package com.reloop.service;

import com.reloop.dto.CommonDto.CategoryResponse;
import com.reloop.dto.CommonDto.PageResponse;
import com.reloop.dto.ListingDto.ListingRequest;
import com.reloop.dto.ListingDto.ListingResponse;
import com.reloop.dto.ListingDto.PublicStats;
import com.reloop.entity.*;
import com.reloop.entity.Enums.*;
import com.reloop.exception.*;
import com.reloop.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class ListingService {

    private static final Set<ListingStatus> LISTED_STATUSES = Set.of(ListingStatus.ACTIVE, ListingStatus.UNAVAILABLE,
            ListingStatus.FLAGGED);

    private final MaterialListingRepository listingRepository;
    private final MaterialCategoryRepository categoryRepository;
    private final MaterialRequestRepository requestRepository;
    private final UserRepository userRepository;
    private final UserProfileRepository profileRepository;
    private final ExchangeRepository exchangeRepository;
    private final FileStorageService storage;
    private final ActivityLogService activityLog;
    private final Mapper mapper;

    // ------------------------------------------------------------------ public browsing

    @Transactional(readOnly = true)
    public PageResponse<ListingResponse> browse(String q, Long categoryId, ConditionGrade condition, String location,
                                                BigDecimal minQuantity, boolean availableOnly, String sort,
                                                int page, int size, Long excludeSupplierId) {
        boolean relevance = "relevance".equalsIgnoreCase(sort);
        int safeSize = Math.min(Math.max(size, 1), 48);
        PageRequest pageable = relevance
                ? PageRequest.of(Math.max(page, 0), safeSize)
                : PageRequest.of(Math.max(page, 0), safeSize, Sort.by(Sort.Direction.DESC, "createdAt"));
        String excludeOrganizationName = excludeSupplierId == null ? null : profileRepository.findByUserId(excludeSupplierId)
                .map(UserProfile::getOrganizationName).map(String::trim).filter(v -> !v.isBlank()).orElse(null);
        var spec = ListingSpecifications.publicSearch(q, categoryId, condition, location, minQuantity,
                availableOnly, relevance, excludeSupplierId, excludeOrganizationName);
        return PageResponse.of(listingRepository.findAll(spec, pageable).map(mapper::toListing));
    }

    @Transactional(readOnly = true)
    public ListingResponse getPublic(Long id) {
        MaterialListing l = find(id);
        if (l.getStatus() != ListingStatus.ACTIVE) {
            throw new ResourceNotFoundException("Material not found");
        }
        return mapper.toListing(l);
    }

    @Transactional(readOnly = true)
    public List<ListingResponse> featured() {
        return listingRepository
                .findTop8ByStatusAndAvailableQuantityGreaterThanOrderByCreatedAtDesc(ListingStatus.ACTIVE, BigDecimal.ZERO)
                .stream().map(mapper::toListing).toList();
    }

    @Transactional(readOnly = true)
    public PublicStats stats() {
        long active = listingRepository.countByStatus(ListingStatus.ACTIVE);
        BigDecimal listed = listingRepository.sumTotal(LISTED_STATUSES);
        long completed = exchangeRepository.countByStatusIn(List.of(ExchangeStatus.COMPLETED, ExchangeStatus.VERIFIED));
        long verified = exchangeRepository.countByStatus(ExchangeStatus.VERIFIED);
        long organizations = userRepository.countByRole(Role.ORGANIZATION);
        return new PublicStats(active, listed, userRepository.countByRole(Role.SUPPLIER) + organizations,
                userRepository.countByRole(Role.BUYER) + organizations, completed, verified);
    }

    @Transactional(readOnly = true)
    public List<CategoryResponse> categories() {
        return categoryRepository.findAllByOrderByNameAsc().stream()
                .map(c -> new CategoryResponse(c.getId(), c.getName(), c.getDescription())).toList();
    }

    // ------------------------------------------------------------------ supplier operations

    @Transactional
    public ListingResponse create(Long supplierId, ListingRequest req, List<MultipartFile> files) {
        User supplier = userRepository.findById(supplierId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        MaterialCategory category = categoryRepository.findById(req.categoryId())
                .orElseThrow(() -> new BadRequestException("Selected category does not exist"));
        List<MultipartFile> images = nonEmpty(files);
        if (!req.saveAsDraft() && images.isEmpty()) {
            throw new BadRequestException("Add at least one photograph before publishing");
        }

        MaterialListing l = new MaterialListing();
        l.setSupplier(supplier);
        l.setCategory(category);
        apply(l, req);
        l.setTotalQuantity(req.quantity());
        l.setAvailableQuantity(req.quantity());
        l.setStatus(req.saveAsDraft() ? ListingStatus.DRAFT : ListingStatus.ACTIVE);
        List<String> stored = new ArrayList<>();
        try {
            for (MultipartFile f : images) {
                String path = storage.store(f);
                stored.add(path);
                l.addImage(new MaterialImage(path));
            }
            l = listingRepository.save(l);
        } catch (RuntimeException ex) {
            stored.forEach(storage::delete);
            throw ex;
        }
        activityLog.log(supplier, "LISTING_CREATED", "LISTING", l.getId(), l.getName() + " (" + l.getStatus() + ")");
        return mapper.toListing(l);
    }

    @Transactional
    public ListingResponse update(Long supplierId, Long id, ListingRequest req, List<MultipartFile> files) {
        MaterialListing l = owned(supplierId, id);
        if (l.getStatus() == ListingStatus.REMOVED || l.getStatus() == ListingStatus.FLAGGED) {
            throw new BusinessRuleException("This listing is under review or removed and cannot be edited");
        }
        MaterialCategory category = categoryRepository.findById(req.categoryId())
                .orElseThrow(() -> new BadRequestException("Selected category does not exist"));

        BigDecimal reserved = l.getTotalQuantity().subtract(l.getAvailableQuantity());
        if (req.quantity().compareTo(reserved) < 0) {
            throw new BusinessRuleException("Quantity cannot be lower than the " + reserved.stripTrailingZeros().toPlainString()
                    + " already reserved for accepted requests");
        }
        l.setCategory(category);
        apply(l, req);
        l.setTotalQuantity(req.quantity());
        l.setAvailableQuantity(req.quantity().subtract(reserved));

        List<Long> removeIds = req.removeImageIds() == null ? List.of() : req.removeImageIds();
        List<String> toDelete = new ArrayList<>();
        l.getImages().removeIf(img -> {
            if (removeIds.contains(img.getId())) {
                toDelete.add(img.getFilePath());
                return true;
            }
            return false;
        });
        List<String> stored = new ArrayList<>();
        try {
            for (MultipartFile f : nonEmpty(files)) {
                String path = storage.store(f);
                stored.add(path);
                l.addImage(new MaterialImage(path));
            }
        } catch (RuntimeException ex) {
            stored.forEach(storage::delete);
            throw ex;
        }
        reindexImages(l);

        if (l.getStatus() == ListingStatus.DRAFT && !req.saveAsDraft()) {
            if (l.getImages().isEmpty()) {
                stored.forEach(storage::delete);
                throw new BadRequestException("Add at least one photograph before publishing");
            }
            l.setStatus(ListingStatus.ACTIVE);
        }
        l = listingRepository.save(l);
        toDelete.forEach(storage::delete);
        activityLog.log(l.getSupplier(), "LISTING_UPDATED", "LISTING", l.getId(), l.getName());
        return mapper.toListing(l);
    }

    @Transactional
    public void delete(Long supplierId, Long id) {
        MaterialListing l = owned(supplierId, id);
        if (requestRepository.existsByListingId(id)) {
            throw new BusinessRuleException("This listing already has requests. Mark it unavailable instead of deleting it");
        }
        List<String> paths = l.getImages().stream().map(MaterialImage::getFilePath).toList();
        listingRepository.delete(l);
        listingRepository.flush();
        paths.forEach(storage::delete);
        activityLog.log(l.getSupplier(), "LISTING_DELETED", "LISTING", id, l.getName());
    }

    @Transactional
    public ListingResponse setAvailability(Long supplierId, Long id, boolean available) {
        MaterialListing l = owned(supplierId, id);
        if (available && l.getStatus() == ListingStatus.UNAVAILABLE) {
            l.setStatus(ListingStatus.ACTIVE);
        } else if (!available && l.getStatus() == ListingStatus.ACTIVE) {
            l.setStatus(ListingStatus.UNAVAILABLE);
        } else {
            throw new BusinessRuleException("A " + l.getStatus() + " listing cannot be changed this way");
        }
        activityLog.log(l.getSupplier(), "LISTING_AVAILABILITY", "LISTING", l.getId(), l.getStatus().name());
        return mapper.toListing(l);
    }

    @Transactional(readOnly = true)
    public PageResponse<ListingResponse> mine(Long supplierId, int page, int size) {
        PageRequest pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 50),
                Sort.by(Sort.Direction.DESC, "createdAt"));
        return PageResponse.of(listingRepository.findBySupplierIdAndStatusNot(supplierId, ListingStatus.REMOVED, pageable)
                .map(mapper::toListing));
    }

    /** Owner or verifier can open any listing regardless of its status. */
    @Transactional(readOnly = true)
    public ListingResponse getForManagement(Long userId, Role role, Long id) {
        MaterialListing l = find(id);
        if (role != Role.VERIFIER && !l.getSupplier().getId().equals(userId)) {
            throw new ForbiddenActionException("You can only view your own listings");
        }
        return mapper.toListing(l);
    }

    // ------------------------------------------------------------------ helpers

    private MaterialListing find(Long id) {
        return listingRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Material not found"));
    }

    private MaterialListing owned(Long supplierId, Long id) {
        MaterialListing l = find(id);
        if (!l.getSupplier().getId().equals(supplierId)) {
            throw new ForbiddenActionException("You can only change your own listings");
        }
        return l;
    }

    private void apply(MaterialListing l, ListingRequest req) {
        l.setName(req.name().trim());
        l.setDescription(req.description());
        l.setComposition(req.composition());
        l.setDimensions(req.dimensions());
        l.setUnit(req.unit());
        l.setConditionGrade(req.conditionGrade());
        l.setLocation(req.location().trim());
        l.setPickupAvailability(req.pickupAvailability());
    }

    private List<MultipartFile> nonEmpty(List<MultipartFile> files) {
        if (files == null) {
            return List.of();
        }
        return files.stream().filter(f -> f != null && !f.isEmpty()).toList();
    }

    private void reindexImages(MaterialListing l) {
        for (int i = 0; i < l.getImages().size(); i++) {
            l.getImages().get(i).setSortOrder(i);
            l.getImages().get(i).setPrimaryImage(i == 0);
        }
    }
}
