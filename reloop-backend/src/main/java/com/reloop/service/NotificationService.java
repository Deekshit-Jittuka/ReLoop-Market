package com.reloop.service;

import com.reloop.dto.CommonDto.NotificationResponse;
import com.reloop.entity.Notification;
import com.reloop.entity.User;
import com.reloop.exception.ForbiddenActionException;
import com.reloop.exception.ResourceNotFoundException;
import com.reloop.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository repository;

    /**
     * Creates a notification. The link points to a section of the recipient's own dashboard,
     * for example section "requests" becomes /supplier/requests for a supplier.
     */
    @Transactional
    public void notifyUser(User recipient, String type, String message, String section) {
        Notification n = new Notification();
        n.setUser(recipient);
        n.setType(type);
        n.setMessage(message.length() > 500 ? message.substring(0, 500) : message);
        n.setLink("/" + recipient.getRole().name().toLowerCase() + "/" + section);
        repository.save(n);
    }

    @Transactional(readOnly = true)
    public List<NotificationResponse> latest(Long userId) {
        return repository.findTop50ByUserIdOrderByCreatedAtDesc(userId).stream().map(this::toDto).toList();
    }

    @Transactional(readOnly = true)
    public long unreadCount(Long userId) {
        return repository.countByUserIdAndReadFalse(userId);
    }

    @Transactional
    public void markRead(Long userId, Long id) {
        Notification n = repository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Notification not found"));
        if (!n.getUser().getId().equals(userId)) {
            throw new ForbiddenActionException("This notification belongs to another user");
        }
        n.setRead(true);
    }

    @Transactional
    public void markAllRead(Long userId) {
        repository.findByUserIdAndReadFalse(userId).forEach(n -> n.setRead(true));
    }

    public NotificationResponse toDto(Notification n) {
        return new NotificationResponse(n.getId(), n.getType(), n.getMessage(), n.getLink(), n.isRead(), n.getCreatedAt());
    }
}
