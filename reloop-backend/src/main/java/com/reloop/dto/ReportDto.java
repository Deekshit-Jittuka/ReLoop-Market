package com.reloop.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public final class ReportDto {

    private ReportDto() {
    }

    /** Listed, requested, exchanged and verified quantities are kept strictly separate. */
    public record CategoryQty(String category, BigDecimal listed, BigDecimal requested, BigDecimal exchanged,
                              BigDecimal verified) {
    }

    public record StatusQty(String group, String status, long count, BigDecimal quantity) {
    }

    public record DayActivity(LocalDate date, BigDecimal listed, BigDecimal requested, BigDecimal exchanged,
                              BigDecimal verified) {
    }

    public record CircularityReport(BigDecimal totalListed, BigDecimal totalRequested, BigDecimal totalExchanged,
                                    BigDecimal totalVerified, List<CategoryQty> byCategory,
                                    List<StatusQty> byStatus, List<DayActivity> byDate) {
    }
}
