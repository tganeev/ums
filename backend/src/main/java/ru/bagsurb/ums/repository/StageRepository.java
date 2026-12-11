package ru.bagsurb.ums.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ru.bagsurb.ums.model.Stage;
import java.util.List;

public interface StageRepository extends JpaRepository<Stage, Long> {
    List<Stage> findAllByOrderBySortOrderAscIdAsc();
}
