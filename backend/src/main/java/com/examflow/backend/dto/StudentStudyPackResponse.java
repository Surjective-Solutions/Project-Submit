package com.examflow.backend.dto;

import java.util.List;

// A study pack as the student's Study Packs page uses it. Unlike StudyPackResponse it never carries the revenue split
// (shares), the sold count or a video address: those stay on the admin and teacher side.
//   owned          true while the student has paid access (also true after it ran out: expiresAt is then in the past)
//   paymentStatus  "pending" while a bank transfer waits for an admin, "rejected" when the last slip was turned down,
//                  otherwise null
public class StudentStudyPackResponse {

    private Integer id;
    private String name;
    private String description;
    private String teacherName;
    private String grade;
    private String subject;
    private Double price;
    private String validity;
    private Integer customDays;
    private String coverUrl;
    private Integer sessions;
    private Integer totalDuration;
    private Boolean owned;
    private String paymentStatus;
    private String rejectionReason;
    private String expiresAt;
    private List<Item> items;

    public static class Item {
        private String recordingCode;
        private String title;
        private Integer order;
        private Recording recording;

        public String getRecordingCode() {
            return recordingCode;
        }

        public void setRecordingCode(String recordingCode) {
            this.recordingCode = recordingCode;
        }

        public String getTitle() {
            return title;
        }

        public void setTitle(String title) {
            this.title = title;
        }

        public Integer getOrder() {
            return order;
        }

        public void setOrder(Integer order) {
            this.order = order;
        }

        public Recording getRecording() {
            return recording;
        }

        public void setRecording(Recording recording) {
            this.recording = recording;
        }
    }

    public static class Recording {
        private String code;
        private String title;
        private String subject;
        private String medium;
        private String classDate;
        private Integer durationMins;

        public String getCode() {
            return code;
        }

        public void setCode(String code) {
            this.code = code;
        }

        public String getTitle() {
            return title;
        }

        public void setTitle(String title) {
            this.title = title;
        }

        public String getSubject() {
            return subject;
        }

        public void setSubject(String subject) {
            this.subject = subject;
        }

        public String getMedium() {
            return medium;
        }

        public void setMedium(String medium) {
            this.medium = medium;
        }

        public String getClassDate() {
            return classDate;
        }

        public void setClassDate(String classDate) {
            this.classDate = classDate;
        }

        public Integer getDurationMins() {
            return durationMins;
        }

        public void setDurationMins(Integer durationMins) {
            this.durationMins = durationMins;
        }
    }

    public Integer getId() {
        return id;
    }

    public void setId(Integer id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getTeacherName() {
        return teacherName;
    }

    public void setTeacherName(String teacherName) {
        this.teacherName = teacherName;
    }

    public String getGrade() {
        return grade;
    }

    public void setGrade(String grade) {
        this.grade = grade;
    }

    public String getSubject() {
        return subject;
    }

    public void setSubject(String subject) {
        this.subject = subject;
    }

    public Double getPrice() {
        return price;
    }

    public void setPrice(Double price) {
        this.price = price;
    }

    public String getValidity() {
        return validity;
    }

    public void setValidity(String validity) {
        this.validity = validity;
    }

    public Integer getCustomDays() {
        return customDays;
    }

    public void setCustomDays(Integer customDays) {
        this.customDays = customDays;
    }

    public String getCoverUrl() {
        return coverUrl;
    }

    public void setCoverUrl(String coverUrl) {
        this.coverUrl = coverUrl;
    }

    public Integer getSessions() {
        return sessions;
    }

    public void setSessions(Integer sessions) {
        this.sessions = sessions;
    }

    public Integer getTotalDuration() {
        return totalDuration;
    }

    public void setTotalDuration(Integer totalDuration) {
        this.totalDuration = totalDuration;
    }

    public Boolean getOwned() {
        return owned;
    }

    public void setOwned(Boolean owned) {
        this.owned = owned;
    }

    public String getPaymentStatus() {
        return paymentStatus;
    }

    public void setPaymentStatus(String paymentStatus) {
        this.paymentStatus = paymentStatus;
    }

    public String getRejectionReason() {
        return rejectionReason;
    }

    public void setRejectionReason(String rejectionReason) {
        this.rejectionReason = rejectionReason;
    }

    public String getExpiresAt() {
        return expiresAt;
    }

    public void setExpiresAt(String expiresAt) {
        this.expiresAt = expiresAt;
    }

    public List<Item> getItems() {
        return items;
    }

    public void setItems(List<Item> items) {
        this.items = items;
    }
}
