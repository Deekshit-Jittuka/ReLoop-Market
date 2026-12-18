package com.reloop.controller;

import com.reloop.dto.ReportDto.CircularityReport;
import com.reloop.security.AuthUser;
import com.reloop.service.DashboardService;
import com.reloop.service.ReportService;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
@Tag(name = "Dashboard and reports")
public class DashboardController {

    private final DashboardService dashboardService;
    private final ReportService reportService;

    @GetMapping("/dashboard/summary")
    public Map<String, Object> summary(@AuthenticationPrincipal AuthUser user) {
        return dashboardService.summary(user.id(), user.role());
    }

    @GetMapping("/reports/circularity")
    public CircularityReport circularity(@AuthenticationPrincipal AuthUser user) {
        return reportService.build(user.id(), user.role());
    }
}
