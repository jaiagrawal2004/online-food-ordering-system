
package com.jai.dto;

import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Embeddable;

import lombok.Data;

@Data
@Embeddable
public class RestaurantDto {

    private String title;

    @Convert(converter = StringListConverter.class)
    @Column(length = 10000)
    private List<String> images = new ArrayList<>();

    private String description;

    private Long id;
}
