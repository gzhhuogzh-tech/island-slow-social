package com.island.admin.repository;

import com.island.admin.domain.AdminAccount;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface AdminAccountRepository extends JpaRepository<AdminAccount, Long> {

    Optional<AdminAccount> findByUsernameAndStatus(String username, Integer status);

    Optional<AdminAccount> findByUsername(String username);

    boolean existsByUsername(String username);
}
