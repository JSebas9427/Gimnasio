package com.gimnasio.service;

import com.gimnasio.model.Establecimiento;
import com.gimnasio.repository.EstablecimientoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional
public class EstablecimientoService {

    private static final String NOMBRE_POR_DEFECTO = "Ethos Gym";

    private final EstablecimientoRepository repository;

    // Si todavía no se ha configurado, se crea con el nombre por defecto
    public Establecimiento obtener() {
        return repository.findById(Establecimiento.ID_UNICO)
                .orElseGet(() -> repository.save(Establecimiento.builder()
                        .id(Establecimiento.ID_UNICO)
                        .nombre(NOMBRE_POR_DEFECTO)
                        .build()));
    }

    public Establecimiento actualizar(Establecimiento datos) {
        Establecimiento e = obtener();
        e.setNombre(datos.getNombre().trim());
        e.setNit(limpiar(datos.getNit()));
        e.setDireccion(limpiar(datos.getDireccion()));
        e.setTelefono(limpiar(datos.getTelefono()));
        return repository.save(e);
    }

    private String limpiar(String s) {
        return (s == null || s.isBlank()) ? null : s.trim();
    }
}
