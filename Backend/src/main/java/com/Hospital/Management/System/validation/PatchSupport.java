package com.Hospital.Management.System.validation;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.ConstraintViolationException;
import jakarta.validation.Validator;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

@Component
public class PatchSupport {
    private final ObjectMapper objectMapper;
    private final Validator validator;

    public PatchSupport(ObjectMapper objectMapper, Validator validator) {
        this.objectMapper = objectMapper;
        this.validator = validator;
    }

    public <T> T merge(JsonNode patch, T target, Set<String> allowedFields) {
        validatePatchFields(patch, allowedFields);
        ObjectNode changes = ((ObjectNode) patch).deepCopy();
        changes.remove("id");
        try {
            objectMapper.readerForUpdating(target).readValue(changes);
        } catch (JsonProcessingException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Patch contains an invalid value.", exception);
        }
        validate(target);
        return target;
    }

    public <T> T merge(JsonNode patch, T current, Class<T> targetType, Set<String> allowedFields) {
        validatePatchFields(patch, allowedFields);
        ObjectNode merged = objectMapper.valueToTree(current);
        merged.setAll((ObjectNode) patch);
        try {
            T result = objectMapper.treeToValue(merged, targetType);
            validate(result);
            return result;
        } catch (JsonProcessingException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Patch contains an invalid value.", exception);
        }
    }

    public void validatePatchFields(JsonNode patch, Set<String> allowedFields) {
        if (patch == null || !patch.isObject()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Patch body must be a JSON object.");
        }

        patch.fieldNames().forEachRemaining(field -> {
            if (!allowedFields.contains(field)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Patch contains an unsupported field.");
            }
        });
    }

    public <T> T readValue(JsonNode value, Class<T> targetType) {
        try {
            return objectMapper.treeToValue(value, targetType);
        } catch (JsonProcessingException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Patch contains an invalid value.", exception);
        }
    }

    public <T> void validate(T target) {
        Set<ConstraintViolation<T>> violations = validator.validate(target);
        if (!violations.isEmpty()) {
            throw new ConstraintViolationException(violations);
        }
    }
}
