package com.reloop.service;

import com.reloop.entity.ActivityLog;
import com.reloop.entity.User;
import com.reloop.repository.ActivityLogRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Writes an audit trail row inside the same transaction as the action it records. */
@Service
@RequiredArgsConstructor
public class ActivityLogService {

    private final ActivityLogRepository repository;

    @Transactional
    public void log(User actor, String action, String entityType, Long entityId, String details) {
        ActivityLog entry = new ActivityLog();
        entry.setActor(actor);
        entry.setAction(action);
        entry.setEntityType(entityType);
        entry.setEntityId(entityId);
        entry.setDetails(details != null && details.length() > 500 ? details.substring(0, 500) : details);
        repository.save(entry);
    }
}
