package com.gimnasio.controller;

import com.gimnasio.dto.CambioCcRequestDTO;
import com.gimnasio.dto.CambioCcResultadoDTO;
import com.gimnasio.dto.ImpactoEliminacionDTO;
import com.gimnasio.dto.ClientePerfilDTO;
import com.gimnasio.dto.ClienteResumenDTO;
import com.gimnasio.model.Cliente;
import com.gimnasio.service.ClienteService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/v1/clientes")
@RequiredArgsConstructor
public class ClienteController {

    private final ClienteService clienteService;

    // Lista simple (solo datos básicos, sin estado)
    @GetMapping
    public ResponseEntity<List<Cliente>> getAll() {
        return ResponseEntity.ok(clienteService.findAll());
    }

    // Lista con estado calculado
    @GetMapping("/con-estado")
    public ResponseEntity<List<ClienteResumenDTO>> getAllConEstado() {
        return ResponseEntity.ok(clienteService.findAllConEstado());
    }

    // Búsqueda con filtro de estado
    // GET /api/v1/clientes/buscar?q=juan&estado=ACTIVO&incluirInactivos=true  (por defecto solo activos)
    @GetMapping("/buscar")
    public ResponseEntity<List<ClienteResumenDTO>> buscar(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String estado,
            @RequestParam(required = false, defaultValue = "false") boolean incluirInactivos) {
        return ResponseEntity.ok(clienteService.buscar(q, estado, incluirInactivos));
    }

    // Perfil completo con historial de facturas
    @GetMapping("/{cc}/perfil")
    public ResponseEntity<ClientePerfilDTO> getPerfil(@PathVariable Integer cc) {
        return ResponseEntity.ok(clienteService.getPerfil(cc));
    }

    @GetMapping("/{cc}")
    public ResponseEntity<Cliente> getById(@PathVariable Integer cc) {
        return ResponseEntity.ok(clienteService.findById(cc));
    }

    @PostMapping
    public ResponseEntity<Cliente> create(@Valid @RequestBody Cliente cliente) {
        return ResponseEntity.status(HttpStatus.CREATED).body(clienteService.save(cliente));
    }

    @PutMapping("/{cc}")
    public ResponseEntity<Cliente> update(@PathVariable Integer cc,
                                          @Valid @RequestBody Cliente cliente) {
        return ResponseEntity.ok(clienteService.update(cc, cliente));
    }

    @DeleteMapping("/{cc}")
    public ResponseEntity<Void> delete(@PathVariable Integer cc) {
        clienteService.delete(cc);
        return ResponseEntity.noContent().build();
    }
    // Qué se borraría con la eliminación definitiva (para la advertencia)
    @GetMapping("/{cc}/impacto-eliminacion")
    public ResponseEntity<ImpactoEliminacionDTO> impactoEliminacion(@PathVariable Integer cc) {
        return ResponseEntity.ok(clienteService.getImpactoEliminacion(cc));
    }

    // Eliminación FÍSICA en cascada: cliente + facturas + accesos. Irreversible.
    // (DELETE /{cc} solo lo desactiva)
    @DeleteMapping("/{cc}/definitivo")
    public ResponseEntity<Void> eliminarDefinitivo(@PathVariable Integer cc) {
        clienteService.eliminarDefinitivo(cc);
        return ResponseEntity.noContent().build();
    }

    // Corregir una CC mal digitada: mueve facturas y accesos a la nueva CC
    @PatchMapping("/{cc}/cc")
    public ResponseEntity<CambioCcResultadoDTO> cambiarCc(@PathVariable Integer cc,
                                                          @Valid @RequestBody CambioCcRequestDTO body) {
        return ResponseEntity.ok(clienteService.cambiarCc(cc, body.getNuevaCc()));
    }

    // Reactivar cliente desactivado
    @PatchMapping("/{cc}/reactivar")
    public ResponseEntity<Void> reactivar(@PathVariable Integer cc) {
        clienteService.reactivar(cc);
        return ResponseEntity.noContent().build();
    }
}
