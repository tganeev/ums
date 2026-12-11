package ru.bagsurb.ums.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import ru.bagsurb.ums.dto.StructureItemDto;
import ru.bagsurb.ums.model.Stage;
import ru.bagsurb.ums.repository.StageRepository;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/stages")
@RequiredArgsConstructor
public class StageController {
    private final StageRepository repo;

    @GetMapping
    public List<StructureItemDto> list() {
        return repo.findAllByOrderBySortOrderAscIdAsc().stream().map(this::toDto).toList();
    }

    @PostMapping
    public StructureItemDto create(@RequestBody StructureItemDto dto) {
        Stage s = Stage.builder()
                .name(nz(dto.getName(), "Новый подпроцесс"))
                .subLabel(nz(dto.getSubLabel(), ""))
                .icon(nz(dto.getIcon(), "fa-circle"))
                .sortOrder(dto.getSortOrder() != null ? dto.getSortOrder() : (int) (repo.count() + 1))
                .build();
        return toDto(repo.save(s));
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody StructureItemDto dto) {
        return repo.findById(id).map(s -> {
            if (dto.getName() != null) s.setName(dto.getName());
            if (dto.getSubLabel() != null) s.setSubLabel(dto.getSubLabel());
            if (dto.getIcon() != null) s.setIcon(dto.getIcon());
            if (dto.getSortOrder() != null) s.setSortOrder(dto.getSortOrder());
            return ResponseEntity.ok(toDto(repo.save(s)));
        }).orElseGet(() -> ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<?> delete(@PathVariable Long id) {
        return repo.findById(id).map(s -> {
            s.getAssessments().clear();
            repo.delete(s);
            return ResponseEntity.ok(Map.of("ok", true));
        }).orElseGet(() -> ResponseEntity.notFound().build());
    }

    private StructureItemDto toDto(Stage s) {
        return StructureItemDto.builder()
                .id(s.getId()).name(s.getName()).subLabel(s.getSubLabel())
                .icon(s.getIcon()).sortOrder(s.getSortOrder()).build();
    }

    private static String nz(String v, String def) { return (v == null || v.isBlank()) ? def : v.trim(); }
}
