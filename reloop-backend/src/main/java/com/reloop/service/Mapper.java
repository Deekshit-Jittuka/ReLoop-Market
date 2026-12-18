package com.reloop.service;

import com.reloop.dto.AuthDto.UserSummary;
import com.reloop.dto.CommonDto.PartyInfo;
import com.reloop.dto.ExchangeDto.DisputeResponse;
import com.reloop.dto.ExchangeDto.ExchangeResponse;
import com.reloop.dto.ListingDto.ImageInfo;
import com.reloop.dto.ListingDto.ListingResponse;
import com.reloop.dto.ListingDto.SupplierInfo;
import com.reloop.dto.RequestDto.RequestResponse;
import com.reloop.entity.*;
import com.reloop.entity.Enums.PartyRole;
import com.reloop.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;

/**
 * Converts entities to response DTOs. Always call it inside a transaction,
 * because it reads lazy relationships.
 */
@Component
@RequiredArgsConstructor
public class Mapper {

    private final UserProfileRepository profileRepository;
    private final ExchangeRepository exchangeRepository;
    private final ExchangeConfirmationRepository confirmationRepository;
    private final DisputeRepository disputeRepository;

    public UserSummary toUserSummary(User u) {
        String org = profileRepository.findByUserId(u.getId()).map(UserProfile::getOrganizationName).orElse(null);
        return new UserSummary(u.getId(), u.getFullName(), u.getEmail(), u.getRole(), org);
    }

    public PartyInfo toParty(User u) {
        String org = profileRepository.findByUserId(u.getId()).map(UserProfile::getOrganizationName).orElse(null);
        return new PartyInfo(u.getId(), u.getFullName(), org, u.getEmail());
    }

    public ListingResponse toListing(MaterialListing l) {
        User s = l.getSupplier();
        UserProfile profile = profileRepository.findByUserId(s.getId()).orElse(null);
        SupplierInfo supplier = new SupplierInfo(s.getId(), s.getFullName(),
                profile == null ? null : profile.getOrganizationName(),
                profile == null ? null : profile.getOrganizationType(),
                profile == null ? null : profile.getCity());
        List<ImageInfo> images = l.getImages().stream().map(i -> new ImageInfo(i.getId(), i.getFilePath())).toList();
        BigDecimal reserved = l.getTotalQuantity().subtract(l.getAvailableQuantity());
        return new ListingResponse(l.getId(), l.getName(), l.getCategory().getId(), l.getCategory().getName(),
                l.getDescription(), l.getComposition(), l.getDimensions(), l.getTotalQuantity(),
                l.getAvailableQuantity(), reserved, l.getUnit(), l.getConditionGrade(), l.getLocation(),
                l.getPickupAvailability(), l.getStatus(), images, supplier, l.getCreatedAt(), l.getUpdatedAt());
    }

    public String firstImage(MaterialListing l) {
        return l.getImages().isEmpty() ? null : l.getImages().get(0).getFilePath();
    }

    public RequestResponse toRequest(MaterialRequest r) {
        MaterialListing l = r.getListing();
        Long exchangeId = exchangeRepository.findByRequestId(r.getId()).map(Exchange::getId).orElse(null);
        return new RequestResponse(r.getId(), l.getId(), l.getName(), firstImage(l), l.getUnit(),
                l.getAvailableQuantity(), toParty(r.getBuyer()), toParty(l.getSupplier()),
                r.getRequestedQuantity(), r.getOfferedQuote(), r.getMessage(), r.getCollectionPreferences(),
                r.getCounterQuantity(), r.getCounterQuote(), r.getCounterMessage(), r.getStatus(), exchangeId,
                r.getCreatedAt(), r.getUpdatedAt());
    }

    public ExchangeResponse toExchange(Exchange e) {
        MaterialListing l = e.getListing();
        BigDecimal supplierQty = confirmedQty(e.getId(), PartyRole.SUPPLIER);
        BigDecimal buyerQty = confirmedQty(e.getId(), PartyRole.BUYER);
        DisputeResponse dispute = disputeRepository.findFirstByExchangeIdOrderByCreatedAtDesc(e.getId())
                .map(this::toDispute).orElse(null);
        return new ExchangeResponse(e.getId(), e.getRequest().getId(), l.getId(), l.getName(), firstImage(l),
                l.getUnit(), toParty(e.getBuyer()), toParty(e.getSupplier()), e.getAgreedQuantity(),
                e.getFinalQuantity(), e.getCollectionLocation(), e.getCollectionSchedule(),
                e.getRequest().getCollectionPreferences(), e.getStatus(), supplierQty, buyerQty, dispute,
                e.getVerifiedBy() == null ? null : e.getVerifiedBy().getFullName(), e.getVerifiedAt(),
                e.getCompletedAt(), e.getCreatedAt(), e.getUpdatedAt());
    }

    public DisputeResponse toDispute(Dispute d) {
        Exchange e = d.getExchange();
        return new DisputeResponse(d.getId(), e.getId(), e.getListing().getName(), e.getListing().getUnit(),
                d.getRaisedBy().getFullName(), d.getReason(), d.getStatus(), e.getAgreedQuantity(),
                confirmedQty(e.getId(), PartyRole.SUPPLIER), confirmedQty(e.getId(), PartyRole.BUYER),
                d.getResolutionNotes(), d.getResolvedBy() == null ? null : d.getResolvedBy().getFullName(),
                d.getCreatedAt(), d.getResolvedAt());
    }

    private BigDecimal confirmedQty(Long exchangeId, PartyRole role) {
        return confirmationRepository.findByExchangeIdAndPartyRole(exchangeId, role)
                .map(ExchangeConfirmation::getConfirmedQuantity).orElse(null);
    }
}
