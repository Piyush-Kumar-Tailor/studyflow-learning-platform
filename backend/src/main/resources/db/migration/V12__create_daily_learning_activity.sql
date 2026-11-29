
-- =========================================================
-- V12: Daily Learning Activity
-- =========================================================

CREATE TABLE daily_learning_activity (
                                         id BIGSERIAL PRIMARY KEY,

                                         enrollment_id BIGINT NOT NULL,
                                         lecture_id BIGINT NOT NULL,

                                         activity_date DATE NOT NULL,

                                         watched_seconds INTEGER NOT NULL DEFAULT 0,

                                         created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                         updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

                                         CONSTRAINT fk_learning_activity_enrollment
                                             FOREIGN KEY (enrollment_id)
                                                 REFERENCES course_enrollments(id)
                                                 ON DELETE RESTRICT,

                                         CONSTRAINT fk_learning_activity_lecture
                                             FOREIGN KEY (lecture_id)
                                                 REFERENCES lectures(id)
                                                 ON DELETE RESTRICT,

                                         CONSTRAINT uq_daily_learning_activity
                                             UNIQUE (enrollment_id, lecture_id, activity_date),

                                         CONSTRAINT chk_learning_activity_watched_seconds
                                             CHECK (watched_seconds >= 0)
);

-- Supports daily and historical activity queries
CREATE INDEX idx_learning_activity_enrollment_date
    ON daily_learning_activity(enrollment_id, activity_date DESC);

-- Supports lecture-specific activity queries
CREATE INDEX idx_learning_activity_lecture
    ON daily_learning_activity(lecture_id);
