package com.gimnasio.controller;

import com.gimnasio.dto.CambioCcRequestDTO;
import com.gimnasio.dto.CambioCcResultadoDTO;
import com.gimnasio.dto.ImpactoEliminacionDTO;
import com.gimnasio.dto.VendedorPerfilDTO;
import com.gimnasio.model.Vendedor;
import com.gimnasio.service.VendedorService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/v1/vendedores")
@RequiredArgsConstructor
public class VendedorController {

    private final VendedorService vendedorService;

    // GET /api/v1/vendedores?soloActivos=true  (sin parámetro: todos, incluidos desactivados)
    @GetMapping
    public ResponseEntity<List<Vendedor>> getAll(
            @RequestParam(required = false, defaultValue = "false") boolean soloActivos) {
        return ResponseEntity.ok(vendedorService.findAll(soloActivos));
    }

    // GET /api/v1/vendedores/buscar?q=juan&incluirInactivos=true  (por defecto solo activos)
    @GetMapping("/buscar")
    public ResponseEntity<List<Vendedor>> buscar(
            @RequestParam(required = false) String q,
            @RequestParam(required = false, defaultValue = "false") boolean incluirInactivos) {
        return ResponseEntity.ok(vendedorService.buscar(q, incluirInactivos));
    }

    // GET /api/v1/vendedores/{cc}/perfil?periodo=todas|hoy|semana|mes|anio
    @GetMapping("/{cc}/perfil")
    public ResponseEntity<VendedorPerfilDTO> getPerfil(
            @PathVariable Integer cc,
            @RequestParam(required = false, defaultValue = "todas") String periodo) {
        return ResponseEntity.ok(vendedorService.getPerfil(cc, periodo));
    }

    @GetMapping("/{cc}")
    public ResponseEntity<Vendedor> getById(@PathVariable Integer cc) {
        return ResponseEntity.ok(vendedorService.findById(cc));
    }

    @PostMapping
    public ResponseEntity<Vendedor> create(@Valid @RequestBody Vendedor vendedor) {
        return ResponseEntity.status(HttpStatus.CREATED).body(vendedorService.save(vendedor));
    }

    @PutMapping("/{cc}")
    public ResponseEntity<Vendedor> update(@PathVariable Integer cc,
                                           @Valid @RequestBody Vendedor vendedor) {
        return ResponseEntity.ok(vendedorService.update(cc, vendedor));
    }

    // Desactivar (no borra nada; igual que con los clientes)
    @DeleteMapping("/{cc}")
    public ResponseEntity<Void> delete(@PathVariable Integer cc) {
        vendedorService.desactivar(cc);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{cc}/reactivar")
    public ResponseEntity<Void> reactivar(@PathVariable Integer cc) {
        vendedorService.reactivar(cc);
        return ResponseEntity.noContent().build();
    }

    // Qué implica la eliminación definitiva (para la advertencia)
    @GetMapping("/{cc}/impacto-eliminacion")
    public ResponseEntity<ImpactoEliminacionDTO> impactoEliminacion(@PathVariable Integer cc) {
        return ResponseEntity.ok(vendedorService.getImpactoEliminacion(cc));
    }

    // Eliminación FÍSICA: empleado + sus accesos. Las facturas NO se borran: si tiene,
    // es obligatorio ?reasignarA=<cc de otro empleado>. Irreversible.
    @DeleteMapping("/{cc}/definitivo")
    public ResponseEntity<Map<String, Object>> eliminarDefinitivo(
            @PathVariable Integer cc,
            @RequestParam(required = false) Integer reasignarA) {
        int reasignadas = vendedorService.eliminarDefinitivo(cc, reasignarA);
        return ResponseEntity.ok(Map.of("facturasReasignadas", reasignadas));
    }

    // Corregir una CC mal digitada: mueve facturas y accesos a la nueva CC
    @PatchMapping("/{cc}/cc")
    public ResponseEntity<CambioCcResultadoDTO> cambiarCc(@PathVariable Integer cc,
                                                          @Valid @RequestBody CambioCcRequestDTO body) {
        return ResponseEntity.ok(vendedorService.cambiarCc(cc, body.getNuevaCc()));
    }
}
