package ru.bagsurb.ums.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ru.bagsurb.ums.model.Department;
import java.util.List;

public interface DepartmentRepository extends JpaRepository<Department, Long> {
    List<Department> findAllByOrderBySortOrderAscIdAsc();
}
