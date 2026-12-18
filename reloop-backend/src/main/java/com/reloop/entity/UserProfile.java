package com.reloop.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "user_profiles")
@Getter
@Setter
@NoArgsConstructor
public class UserProfile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Column(name = "organization_name", length = 150)
    private String organizationName;

    @Column(name = "organization_type", length = 60)
    private String organizationType;

    @Column(length = 255)
    private String address;

    @Column(length = 100)
    private String city;

    @Column(length = 1000)
    private String about;
}
