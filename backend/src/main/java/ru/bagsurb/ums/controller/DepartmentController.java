package ru.bagsurb.ums.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import ru.bagsurb.ums.dto.StructureItemDto;
import ru.bagsurb.ums.model.Department;
import ru.bagsurb.ums.repository.AssessmentRepository;
import ru.bagsurb.ums.repository.DepartmentRepository;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/departments")
@RequiredArgsConstructor
public class DepartmentController {
    private final DepartmentRepository repo;
    private final AssessmentRepository assessmentRepo;

    @GetMapping
    public List<StructureItemDto> list() {
        return repo.findAllByOrderBySortOrderAscIdAsc().stream().map(this::toDto).toList();
    }

    @PostMapping
    public StructureItemDto create(@RequestBody StructureItemDto dto) {
        Department d = Department.builder()
                .name(nz(dto.getName(), "Новое подразделение"))
                .subLabel(nz(dto.getSubLabel(), ""))
                .icon(nz(dto.getIcon(), "fa-building"))
                .sortOrder(dto.getSortOrder() != null ? dto.getSortOrder() : (int) (repo.count() + 1))
                .build();
        return toDto(repo.save(d));
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody StructureItemDto dto) {
        return repo.findById(id).map(d -> {
            if (dto.getName() != null) d.setName(dto.getName());
            if (dto.getSubLabel() != null) d.setSubLabel(dto.getSubLabel());
            if (dto.getIcon() != null) d.setIcon(dto.getIcon());
            if (dto.getSortOrder() != null) d.setSortOrder(dto.getSortOrder());
            return ResponseEntity.ok(toDto(repo.save(d)));
        }).orElseGet(() -> ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<?> delete(@PathVariable Long id) {
        return repo.findById(id).map(d -> {
            d.getAssessments().clear();
            repo.delete(d);
            return ResponseEntity.ok(Map.of("ok", true));
        }).orElseGet(() -> ResponseEntity.notFound().build());
    }

    private StructureItemDto toDto(Department d) {
        return StructureItemDto.builder()
                .id(d.getId()).name(d.getName()).subLabel(d.getSubLabel())
                .icon(d.getIcon()).sortOrder(d.getSortOrder()).build();
    }

    private static String nz(String v, String def) { return (v == null || v.isBlank()) ? def : v.trim(); }
}
