package ru.bagsurb.ums.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import ru.bagsurb.ums.dto.AssessmentDto;
import ru.bagsurb.ums.model.Assessment;
import ru.bagsurb.ums.model.Department;
import ru.bagsurb.ums.model.Stage;
import ru.bagsurb.ums.repository.AssessmentRepository;
import ru.bagsurb.ums.repository.DepartmentRepository;
import ru.bagsurb.ums.repository.StageRepository;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

import java.time.Instant;
import java.util.*;

@RestController
@RequestMapping("/api/assessments")
@RequiredArgsConstructor
public class AssessmentController {
    private final AssessmentRepository repo;
    private final StageRepository stageRepo;
    private final DepartmentRepository deptRepo;
    private final ObjectMapper objectMapper;

    @GetMapping
    public List<AssessmentDto> list() {
        List<Assessment> all = repo.findAll();
        List<AssessmentDto> out = new ArrayList<>();
        for (Assessment a : all) {
            out.add(toDto(a));
        }
        return out;
    }

    @PutMapping("/{stageId}/{departmentId}")
    public ResponseEntity<?> upsert(@PathVariable Long stageId, @PathVariable Long departmentId,
                                    @RequestBody Map<String, Object> body) {
        Optional<Stage> stage = stageRepo.findById(stageId);
        Optional<Department> dept = deptRepo.findById(departmentId);
        if (stage.isEmpty() || dept.isEmpty()) return ResponseEntity.badRequest().body(Map.of("error", "Stage or department not found"));

        @SuppressWarnings("unchecked")
        Map<String, Object> data = body.get("data") instanceof Map ? (Map<String, Object>) body.get("data") : body;
        // if empty payload -> delete
        if (data == null || data.isEmpty()) {
            repo.deleteByStageIdAndDepartmentId(stageId, departmentId);
            return ResponseEntity.ok(Map.of("ok", true, "deleted", true));
        }

        Assessment a = repo.findByStageIdAndDepartmentId(stageId, departmentId).orElseGet(() -> {
            Assessment n = new Assessment();
            n.setStage(stage.get());
            n.setDepartment(dept.get());
            return n;
        });
        try {
            a.setDataJson(objectMapper.writeValueAsString(data));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", "Invalid data"));
        }
        a.setUpdatedAt(Instant.now());
        repo.save(a);
        return ResponseEntity.ok(toDto(a));
    }

    @DeleteMapping("/{stageId}/{departmentId}")
    @Transactional
    public ResponseEntity<?> delete(@PathVariable Long stageId, @PathVariable Long departmentId) {
        repo.deleteByStageIdAndDepartmentId(stageId, departmentId);
        return ResponseEntity.ok(Map.of("ok", true));
    }

    private AssessmentDto toDto(Assessment a) {
        Map<String, Object> data = Collections.emptyMap();
        try {
            if (a.getDataJson() != null && !a.getDataJson().isBlank()) {
                data = objectMapper.readValue(a.getDataJson(), new TypeReference<Map<String, Object>>() {});
            }
        } catch (Exception ignored) {}
        return AssessmentDto.builder()
                .stageId(a.getStage().getId())
                .departmentId(a.getDepartment().getId())
                .data(data)
                .updatedAt(a.getUpdatedAt() != null ? a.getUpdatedAt().toString() : null)
                .build();
    }
}
