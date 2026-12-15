package com.gimnasio.service;

import com.gimnasio.dto.CambioCcResultadoDTO;
import com.gimnasio.dto.ImpactoEliminacionDTO;
import com.gimnasio.repository.AccesoRepository;
import lombok.extern.slf4j.Slf4j;
import com.gimnasio.dto.ClientePerfilDTO;
import com.gimnasio.dto.ClienteResumenDTO;
import com.gimnasio.dto.FacturaResponseDTO;
import com.gimnasio.model.Cliente;
import com.gimnasio.model.Factura;
import com.gimnasio.model.enums.TipoFactura;
import com.gimnasio.repository.BusquedaSpecs;
import com.gimnasio.repository.ClienteRepository;
import org.springframework.data.domain.Sort;
import com.gimnasio.repository.FacturaRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class ClienteService {

    private final ClienteRepository clienteRepository;
    private final FacturaRepository  facturaRepository;
    private final AccesoRepository   accesoRepository;

    // ── CRUD base ─────────────────────────────────────────────────────────

    public List<Cliente> findAll() {
        return clienteRepository.findAll().stream()
                .filter(c -> c.getActivo() == null || c.getActivo() == 1)
                .collect(Collectors.toList());
    }

    public Cliente findById(Integer cc) {
        return clienteRepository.findById(cc)
                .orElseThrow(() -> new EntityNotFoundException("Cliente no encontrado con CC: " + cc));
    }

    public Cliente save(Cliente cliente) {
        if (clienteRepository.existsById(cliente.getCc()))
            throw new IllegalArgumentException("Ya existe un cliente con CC: " + cliente.getCc());
        return clienteRepository.save(cliente);
    }

    public Cliente update(Integer cc, Cliente clienteActualizado) {
        Cliente cliente = findById(cc);
        cliente.setNombre1(clienteActualizado.getNombre1());
        cliente.setNombre2(clienteActualizado.getNombre2());
        cliente.setApellido1(clienteActualizado.getApellido1());
        cliente.setApellido2(clienteActualizado.getApellido2());
        cliente.setTelefono(clienteActualizado.getTelefono());
        cliente.setCorreo(clienteActualizado.getCorreo());
        cliente.setFechaNacimiento(clienteActualizado.getFechaNacimiento());
        return clienteRepository.save(cliente);
    }

    public void delete(Integer cc) {
        Cliente cliente = clienteRepository.findById(cc)
                .orElseThrow(() -> new EntityNotFoundException("Cliente no encontrado con CC: " + cc));
        cliente.setActivo(0);
        clienteRepository.save(cliente);
    }
    // ── Eliminación definitiva (física, en cascada) ───────────────────────

    @Transactional(readOnly = true)
    public ImpactoEliminacionDTO getImpactoEliminacion(Integer cc) {
        Cliente c = findById(cc);
        return ImpactoEliminacionDTO.builder()
                .cc(cc)
                .nombreCompleto(nombreCompleto(c))
                .tipoPersona("CLIENTE")
                .facturas(facturaRepository.countByCliente_Cc(cc))
                .totalFacturado(facturaRepository.sumPagadoByCliente(cc))
                .accesos(accesoRepository.countByCcAndTipoPersona(cc, "CLIENTE"))
                .build();
    }

    // Borra el cliente, todas sus facturas (con sus detalles) y sus registros de acceso.
    // Pensado para corregir clientes creados por error; no se puede deshacer.
    public void eliminarDefinitivo(Integer cc) {
        Cliente cliente = findById(cc);
        List<Factura> facturas = facturaRepository.findByCliente_Cc(cc);
        facturaRepository.deleteAll(facturas);          // cascade → detalle_factura
        int accesos = accesoRepository.eliminarDePersona(cc, "CLIENTE");
        clienteRepository.deleteById(cliente.getCc());
        log.warn("Cliente CC {} eliminado definitivamente ({} facturas, {} accesos)", cc, facturas.size(), accesos);
    }

    // ── Cambio de CC ──────────────────────────────────────────────────────
    // La CC es la llave primaria, así que no se puede editar en sitio: se crea el
    // cliente con la nueva CC, se le pasan las facturas y accesos, y se borra el anterior.
    public CambioCcResultadoDTO cambiarCc(Integer ccAnterior, Integer ccNueva) {
        Cliente anterior = findById(ccAnterior);
        if (ccAnterior.equals(ccNueva))
            throw new IllegalArgumentException("La nueva CC es igual a la actual");
        if (clienteRepository.existsById(ccNueva))
            throw new IllegalArgumentException("Ya existe un cliente con la CC " + ccNueva);

        Cliente nuevo = Cliente.builder()
                .cc(ccNueva)
                .nombre1(anterior.getNombre1()).nombre2(anterior.getNombre2())
                .apellido1(anterior.getApellido1()).apellido2(anterior.getApellido2())
                .fechaRegistro(anterior.getFechaRegistro())
                .fechaNacimiento(anterior.getFechaNacimiento())
                .telefono(anterior.getTelefono()).correo(anterior.getCorreo())
                .activo(anterior.getActivo())
                .build();
        nuevo = clienteRepository.saveAndFlush(nuevo);

        int facturas = facturaRepository.reasignarCliente(ccAnterior, nuevo);
        int accesos  = accesoRepository.cambiarCc(ccAnterior, ccNueva, "CLIENTE");
        clienteRepository.deleteById(ccAnterior);

        log.warn("Cliente CC {} → {} ({} facturas, {} accesos)", ccAnterior, ccNueva, facturas, accesos);
        return CambioCcResultadoDTO.builder()
                .ccAnterior(ccAnterior).ccNueva(ccNueva)
                .facturasActualizadas(facturas).accesosActualizados(accesos)
                .build();
    }

    // activo NULL (registros antiguos) cuenta como activo
    private boolean estaActivo(Cliente c) {
        return c.getActivo() == null || c.getActivo() == 1;
    }

    private String nombreCompleto(Cliente c) {
        return String.join(" ", java.util.stream.Stream.of(c.getNombre1(), c.getNombre2(), c.getApellido1(), c.getApellido2())
                .filter(s -> s != null && !s.isBlank()).toList());
    }

    public void reactivar(Integer cc) {
        Cliente cliente = clienteRepository.findById(cc)
                .orElseThrow(() -> new EntityNotFoundException("Cliente no encontrado con CC: " + cc));
        cliente.setActivo(1);
        clienteRepository.save(cliente);
    }

    // ── Lista con estado calculado ────────────────────────────────────────

    @Transactional(readOnly = true)
    public List<ClienteResumenDTO> findAllConEstado() {
        return clienteRepository.findAll().stream()
                .filter(c -> c.getActivo() == null || c.getActivo() == 1)
                .map(this::toResumen)
                .collect(Collectors.toList());
    }
    // ── Búsqueda + filtro por estado ──────────────────────────────────────

    @Transactional(readOnly = true)
    public List<ClienteResumenDTO> buscar(String q, String estado, boolean incluirInactivos) {
        // Nombre + apellido, nombre, apellido o cédula, en cualquier orden (ver BusquedaSpecs)
        List<Cliente> clientes = clienteRepository.findAll(
                BusquedaSpecs.clientes(q, incluirInactivos), Sort.by("apellido1", "nombre1"));

        return clientes.stream()
                .map(this::toResumen)
                .filter(r -> estado == null || estado.isBlank() || estado.equalsIgnoreCase("TODOS")
                        || r.getEstado().equalsIgnoreCase(estado))
                .collect(Collectors.toList());
    }

    // ── Perfil completo del cliente ───────────────────────────────────────

    @Transactional(readOnly = true)
    public ClientePerfilDTO getPerfil(Integer cc) {
        Cliente cliente = findById(cc);
        List<Factura> facturas = facturaRepository.findByCliente_Cc(cc);

        // Última mensualidad para calcular estado
        Factura ultimaMensualidad = facturas.stream()
                .filter(f -> f.getTipo() == TipoFactura.MENSUALIDAD && f.getFechaFin() != null)
                .max(Comparator.comparing(Factura::getFechaFin))
                .orElse(null);

        String    estado          = calcularEstado(ultimaMensualidad);
        LocalDate ultimaFechaFin  = ultimaMensualidad != null ? ultimaMensualidad.getFechaFin() : null;
        String    ultimoPlan      = ultimaMensualidad != null && ultimaMensualidad.getPlan() != null
                                    ? ultimaMensualidad.getPlan().getNombre() : null;
        Integer   diasRestantes   = calcularDiasRestantes(ultimaFechaFin);

        List<FacturaResponseDTO> facturasDTO = facturas.stream()
                .sorted(Comparator.comparing(
                        f -> f.getFechaFactura() != null ? f.getFechaFactura() : LocalDate.MIN,
                        Comparator.reverseOrder()))
                .map(FacturaResponseDTO::from)
                .collect(Collectors.toList());

        return ClientePerfilDTO.builder()
                .cc(cliente.getCc())
                .nombre1(cliente.getNombre1())
                .nombre2(cliente.getNombre2())
                .apellido1(cliente.getApellido1())
                .apellido2(cliente.getApellido2())
                .nombreCompleto(cliente.getNombre1() + " " + cliente.getApellido1())
                .telefono(cliente.getTelefono())
                .correo(cliente.getCorreo())
                .fechaRegistro(cliente.getFechaRegistro())
                .activo(estaActivo(cliente))
                .estado(estado)
                .ultimaFechaFin(ultimaFechaFin)
                .ultimoPlan(ultimoPlan)
                .diasRestantes(diasRestantes)
                .facturas(facturasDTO)
                .build();
    }

    // ── Helpers ───────────────────────────────────────────────────────────

    private ClienteResumenDTO toResumen(Cliente c) {
        List<Factura> facturas = facturaRepository.findByCliente_Cc(c.getCc());

        Factura ultima = facturas.stream()
                .filter(f -> f.getTipo() == TipoFactura.MENSUALIDAD && f.getFechaFin() != null)
                .max(Comparator.comparing(Factura::getFechaFin))
                .orElse(null);

        LocalDate fechaFin   = ultima != null ? ultima.getFechaFin() : null;
        String    plan       = ultima != null && ultima.getPlan() != null ? ultima.getPlan().getNombre() : null;

        return ClienteResumenDTO.builder()
                .cc(c.getCc())
                .nombreCompleto(c.getNombre1() + " " + c.getApellido1())
                .telefono(c.getTelefono())
                .correo(c.getCorreo())
                .fechaRegistro(c.getFechaRegistro())
                .activo(estaActivo(c))
                .estado(calcularEstado(ultima))
                .ultimaFechaFin(fechaFin)
                .ultimoPlan(plan)
                .diasRestantes(calcularDiasRestantes(fechaFin))
                .build();
    }

    private String calcularEstado(Factura ultimaMensualidad) {
        if (ultimaMensualidad == null || ultimaMensualidad.getFechaFin() == null)
            return "SIN_PLAN";
        return ultimaMensualidad.getFechaFin().isBefore(LocalDate.now())
                ? "AGOTADO" : "ACTIVO";
    }

    private Integer calcularDiasRestantes(LocalDate fechaFin) {
        if (fechaFin == null) return null;
        return (int) ChronoUnit.DAYS.between(LocalDate.now(), fechaFin);
    }
}
