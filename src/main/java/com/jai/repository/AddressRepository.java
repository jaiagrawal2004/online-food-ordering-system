package com.jai.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.jai.model.Address;

public interface AddressRepository extends JpaRepository<Address, Long> {

}
