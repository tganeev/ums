package ru.bagsurb.ums.dto;
import lombok.*;
import java.util.Map;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class AssessmentDto {
    private Long stageId;
    private Long departmentId;
    private Map<String, Object> data;
    private String updatedAt;
}
