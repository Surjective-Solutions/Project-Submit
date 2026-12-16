package com.examflow.backend.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import com.examflow.backend.entity.StudyPack;
import com.examflow.backend.entity.StudyPackPurchase;

// When a student's access to a study pack starts and ends. Used when a purchase is paid or approved, and whenever the
// pages ask whether a student still has access.
public final class StudyPackAccessRules {

    private StudyPackAccessRules() {
    }

    // What "until exam day" means. Add the official dates here as they are announced: the key is the level and the
    // exam year, the value the day of the exam (access lasts until the end of that day). The 2028 dates are
    // PLACEHOLDERS until the official ones are announced.
    private static final Map<String, LocalDate> EXAM_DAYS = Map.of(
            "AL2027", LocalDate.of(2027, 8, 3),
            "OL2027", LocalDate.of(2027, 12, 7),
            "AL2028", LocalDate.of(2028, 8, 7), // placeholder, not official
            "OL2028", LocalDate.of(2028, 12, 4)); // placeholder, not official

    // The access period used when a pack says "until exam day" but its exam day is not known or has already passed.
    private static final int FALLBACK_MONTHS = 6;

    private static final Pattern LEVEL_AL = Pattern.compile("\\bA\\s*/\\s*L\\b|\\bAL\\b|advanced", Pattern.CASE_INSENSITIVE);
    private static final Pattern LEVEL_OL = Pattern.compile("\\bO\\s*/\\s*L\\b|\\bOL\\b|ordinary", Pattern.CASE_INSENSITIVE);
    private static final Pattern YEAR = Pattern.compile("\\b(20\\d\\d)\\b");

    // The moment access ends for a pack bought (or approved) at `from`.
    public static LocalDateTime expiryFor(StudyPack pack, LocalDateTime from) {
        String validity = pack.getValidityType();
        if (validity == null) {
            return from.plusMonths(FALLBACK_MONTHS);
        }
        switch (validity) {
            case "1m":
                return from.plusMonths(1);
            case "3m":
                return from.plusMonths(3);
            case "6m":
                return from.plusMonths(6);
            case StudyPack.VALIDITY_CUSTOM:
                Integer days = pack.getValidityDays();
                return from.plusDays(days != null && days > 0 ? days : 1);
            case StudyPack.VALIDITY_EXAM:
                LocalDate examDay = examDayFor(pack.getGrade());
                if (examDay != null) {
                    LocalDateTime end = examDay.atTime(LocalTime.MAX);
                    if (end.isAfter(from)) {
                        return end;
                    }
                }
                return from.plusMonths(FALLBACK_MONTHS);
            default:
                return from.plusMonths(FALLBACK_MONTHS);
        }
    }

    // The exam day for a pack grade label such as "Grade 13 · A/L 2027", or null when it is not known.
    static LocalDate examDayFor(String gradeLabel) {
        if (gradeLabel == null) {
            return null;
        }
        String level = LEVEL_AL.matcher(gradeLabel).find() ? "AL" : LEVEL_OL.matcher(gradeLabel).find() ? "OL" : null;
        Matcher year = YEAR.matcher(gradeLabel);
        if (level == null || !year.find()) {
            return null;
        }
        return EXAM_DAYS.get(level + year.group(1));
    }

    // A paid purchase whose access has not ended.
    public static boolean isActive(StudyPackPurchase purchase, LocalDateTime now) {
        return StudyPackPurchase.STATUS_PAID.equals(purchase.getStatus())
                && (purchase.getExpiresDateTime() == null || purchase.getExpiresDateTime().isAfter(now));
    }
}
