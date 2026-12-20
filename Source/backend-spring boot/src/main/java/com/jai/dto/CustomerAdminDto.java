package com.jai.dto;

import com.jai.model.User;

public class CustomerAdminDto {

    private Long id;
    private String fullName;
    private String email;
    private String status;
    private String role;

    public CustomerAdminDto(User user) {
        this.id = user.getId();
        this.fullName = user.getFullName();
        this.email = user.getEmail();
        this.status = user.getStatus();
        this.role = user.getRole() != null ? user.getRole().name() : null;
    }

    public Long getId() {
        return id;
    }

    public String getFullName() {
        return fullName;
    }

    public String getEmail() {
        return email;
    }

    public String getStatus() {
        return status;
    }

    public String getRole() {
        return role;
    }
}