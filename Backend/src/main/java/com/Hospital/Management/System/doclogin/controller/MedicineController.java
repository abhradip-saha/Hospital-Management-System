package com.Hospital.Management.System.doclogin.controller;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.Hospital.Management.System.doclogin.entity.Medicine;
import com.Hospital.Management.System.doclogin.repository.MedicineRepository;

import java.util.List;

import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;

import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.transaction.annotation.Transactional;
import java.util.HashMap;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import jakarta.validation.Valid;
import tools.jackson.databind.JsonNode;
import com.Hospital.Management.System.validation.PatchSupport;

@CrossOrigin(origins = "${app.cors.allowed-origin}")
@RestController
@RequestMapping ("/api/medicines")
public class MedicineController {

    private final MedicineRepository medicineRepository;
    private final PatchSupport patchSupport;
    
    public MedicineController(MedicineRepository medicineRepository, PatchSupport patchSupport) {
        super();
        this.medicineRepository = medicineRepository;
        this.patchSupport = patchSupport;
    }

    @PostMapping("/insert")   
    public Medicine createMedicine(@Valid @RequestBody Medicine medicine) {
        medicine.setId(null);
        medicine.setDrugName(normalizeUniqueDrugName(medicine.getDrugName(), null));
        if (medicine.getGstRate() == null) {
            medicine.setGstRate(java.math.BigDecimal.ZERO);
        }
        return medicineRepository.save(medicine);
    }

    @GetMapping
    public List<Medicine> getAllMedicines()
    {
        return medicineRepository.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Medicine> getMedicineById(@PathVariable UUID id) {
        return medicineRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PatchMapping({"/update/{id}", "/{id}"})
    @Transactional
    public ResponseEntity<Medicine> updateMedicine(
            @PathVariable UUID id,
            @RequestBody JsonNode patch) {
        return medicineRepository.findAllByIdForUpdate(Set.of(id)).stream().findFirst()
                .map(medicine -> {
                    Set<String> allowedFields = Set.of("drugName", "stock", "price", "gstRate");
                    patchSupport.validatePatchFields(patch, allowedFields);
                    JsonNode requestedName = patch.get("drugName");
                    if (requestedName != null && requestedName.isTextual()) {
                        String normalizedName = requestedName.asText().trim();
                        if (medicineRepository.existsByDrugNameIgnoreCaseAndIdNot(normalizedName, id)) {
                            throw new ResponseStatusException(HttpStatus.CONFLICT, "Medicine name is not unique.");
                        }
                    }
                    patchSupport.merge(patch, medicine, allowedFields);
                    medicine.setDrugName(normalizeUniqueDrugName(medicine.getDrugName(), id));
                    return ResponseEntity.ok(medicineRepository.save(medicine));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    private String normalizeUniqueDrugName(String drugName, UUID ignoredId) {
        String normalizedName = drugName.trim();
        boolean alreadyExists = ignoredId == null
                ? medicineRepository.existsByDrugNameIgnoreCase(normalizedName)
                : medicineRepository.existsByDrugNameIgnoreCaseAndIdNot(normalizedName, ignoredId);
        if (alreadyExists) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Medicine name is not unique.");
        }
        return normalizedName;
    }

    @DeleteMapping("/delete/{id}")
    public ResponseEntity<Map<String, Boolean>> deleteMedicine(@PathVariable UUID id) {
        return medicineRepository.findById(id)
                .map(medicine -> {
                    medicineRepository.delete(medicine);
                    Map<String, Boolean> response = new HashMap<>();
                    response.put("deleted", true);
                    return ResponseEntity.ok(response);
                })
                .orElse(ResponseEntity.notFound().build());
    }
}
