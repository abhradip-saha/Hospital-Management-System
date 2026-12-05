package com.Hospital.Management.System.doclogin.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.Hospital.Management.System.doclogin.entity.Appointment;
import java.util.UUID;

@Repository 
public interface AppointmentsRepository extends JpaRepository<Appointment, UUID>{

}
