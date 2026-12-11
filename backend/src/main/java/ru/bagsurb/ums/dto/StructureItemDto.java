package ru.bagsurb.ums.dto;
import lombok.*;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class StructureItemDto {
    private Long id;
    private String name;
    private String subLabel;
    private String icon;
    private Integer sortOrder;
}
