package ru.bagsurb.ums.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ru.bagsurb.ums.model.User;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByUsername(String username);
}
