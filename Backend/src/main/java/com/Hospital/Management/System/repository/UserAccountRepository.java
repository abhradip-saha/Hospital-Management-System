package com.Hospital.Management.System.repository;

import com.Hospital.Management.System.entity.UserAccount;
import com.Hospital.Management.System.security.UserRole;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserAccountRepository extends JpaRepository<UserAccount, UUID> {
    Optional<UserAccount> findByUsername(String username);

    boolean existsByUsername(String username);

    boolean existsByUsernameAndIdNot(String username, UUID id);

    boolean existsByRole(UserRole role);

    List<UserAccount> findAllByRole(UserRole role);
}
