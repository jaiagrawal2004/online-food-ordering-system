
package com.jai.dto;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.stream.Collectors;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter
public class StringListConverter
        implements AttributeConverter<List<String>, String> {

    @Override
    public String convertToDatabaseColumn(List<String> images) {
        if (images == null || images.isEmpty()) {
            return "";
        }

        return images.stream()
                .map(image -> Base64.getEncoder().encodeToString(
                        (image == null ? "" : image).getBytes(StandardCharsets.UTF_8)))
                .collect(Collectors.joining(","));
    }

    @Override
    public List<String> convertToEntityAttribute(String value) {
        if (value == null || value.isBlank()) {
            return new ArrayList<>();
        }

        List<String> images = new ArrayList<>();

        for (String encoded : value.split(",", -1)) {
            images.add(new String(
                    Base64.getDecoder().decode(encoded),
                    StandardCharsets.UTF_8));
        }

        return images;
    }
}
