package ru.bagsurb.ums.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "stages")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Stage {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(name = "sub_label")
    private String subLabel;

    private String icon;

    @Column(name = "sort_order")
    private Integer sortOrder;

    @OneToMany(mappedBy = "stage", cascade = CascadeType.ALL, orphanRemoval = true)
    @JsonIgnore
    @Builder.Default
    private List<Assessment> assessments = new ArrayList<>();
}
