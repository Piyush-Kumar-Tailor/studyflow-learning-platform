
package com.studyflow.backend.enrollment.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record RecordLearningActivityRequest(

        @NotNull(message = "Watched seconds are required")
        @Min(value = 1, message = "Watched time must be at least 1 second")
        @Max(value = 30, message = "Watched time cannot exceed 30 seconds")
        Integer watchedSeconds

) {}
