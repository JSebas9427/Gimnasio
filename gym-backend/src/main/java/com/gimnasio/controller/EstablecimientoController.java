package com.gimnasio.controller;

import com.gimnasio.model.Establecimiento;
import com.gimnasio.service.EstablecimientoService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

// Datos del gimnasio que aparecen en la factura (nombre, NIT, dirección, teléfono)
@RestController
@RequestMapping("/v1/establecimiento")
@RequiredArgsConstructor
public class EstablecimientoController {

    private final EstablecimientoService establecimientoService;

    @GetMapping
    public ResponseEntity<Establecimiento> obtener() {
        return ResponseEntity.ok(establecimientoService.obtener());
    }

    @PutMapping
    public ResponseEntity<Establecimiento> actualizar(@Valid @RequestBody Establecimiento datos) {
        return ResponseEntity.ok(establecimientoService.actualizar(datos));
    }
}
