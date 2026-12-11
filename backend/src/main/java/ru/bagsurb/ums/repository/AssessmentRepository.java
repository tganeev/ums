package ru.bagsurb.ums.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ru.bagsurb.ums.model.Assessment;
import java.util.List;
import java.util.Optional;

public interface AssessmentRepository extends JpaRepository<Assessment, Long> {
    Optional<Assessment> findByStageIdAndDepartmentId(Long stageId, Long departmentId);
    List<Assessment> findAll();
    void deleteByStageIdAndDepartmentId(Long stageId, Long departmentId);
}
