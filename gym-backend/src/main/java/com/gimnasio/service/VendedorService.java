package com.gimnasio.service;

import com.gimnasio.dto.CambioCcResultadoDTO;
import com.gimnasio.dto.FacturaResponseDTO;
import com.gimnasio.dto.ImpactoEliminacionDTO;
import com.gimnasio.repository.AccesoRepository;
import lombok.extern.slf4j.Slf4j;
import java.util.stream.Stream;
import com.gimnasio.dto.VendedorPerfilDTO;
import com.gimnasio.model.Factura;
import com.gimnasio.model.Vendedor;
import com.gimnasio.model.enums.TipoFactura;
import com.gimnasio.repository.FacturaRepository;
import com.gimnasio.repository.VendedorRepository;
import com.gimnasio.repository.BusquedaSpecs;
import org.springframework.data.domain.Sort;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class VendedorService {

    private final VendedorRepository vendedorRepository;
    private final FacturaRepository  facturaRepository;
    private final AccesoRepository   accesoRepository;

    // ── CRUD base ─────────────────────────────────────────────────────────

    public List<Vendedor> findAll(boolean soloActivos) {
        return vendedorRepository.findAll(BusquedaSpecs.vendedores(null, !soloActivos),
                Sort.by("apellido1", "nombre1"));
    }

    public Vendedor findById(Integer cc) {
        return vendedorRepository.findById(cc)
                .orElseThrow(() -> new EntityNotFoundException("Vendedor no encontrado con CC: " + cc));
    }

    public Vendedor save(Vendedor vendedor) {
        if (vendedorRepository.existsById(vendedor.getCc()))
            throw new IllegalArgumentException("Ya existe un vendedor con CC: " + vendedor.getCc());
        return vendedorRepository.save(vendedor);
    }

    public Vendedor update(Integer cc, Vendedor v) {
        Vendedor vendedor = findById(cc);
        vendedor.setNombre1(v.getNombre1());
        vendedor.setNombre2(v.getNombre2());
        vendedor.setApellido1(v.getApellido1());
        vendedor.setApellido2(v.getApellido2());
        vendedor.setCargo(v.getCargo());
        vendedor.setTelefono(v.getTelefono());
        vendedor.setCorreo(v.getCorreo());
        return vendedorRepository.save(vendedor);
    }

    // ── Desactivar / reactivar (acción normal: no se pierde nada) ─────────

    public void desactivar(Integer cc) {
        Vendedor v = findById(cc);
        v.setActivo(false);
        vendedorRepository.save(v);
    }

    public void reactivar(Integer cc) {
        Vendedor v = findById(cc);
        v.setActivo(true);
        vendedorRepository.save(v);
    }

    // ── Eliminación definitiva (física) ───────────────────────────────────
    // Solo para empleados creados por error. Sus facturas NUNCA se borran:
    // si tiene facturas, hay que indicar a qué empleado se pasan (reasignarA).

    @Transactional(readOnly = true)
    public ImpactoEliminacionDTO getImpactoEliminacion(Integer cc) {
        Vendedor v = findById(cc);
        return ImpactoEliminacionDTO.builder()
                .cc(cc)
                .nombreCompleto(String.join(" ", Stream.of(v.getNombre1(), v.getNombre2(), v.getApellido1(), v.getApellido2())
                        .filter(s -> s != null && !s.isBlank()).toList()))
                .tipoPersona("EMPLEADO")
                .facturas(facturaRepository.countByVendedor_Cc(cc))
                .totalFacturado(facturaRepository.sumIngresosByVendedor(cc, null, null))
                .accesos(accesoRepository.countByCcAndTipoPersona(cc, "EMPLEADO"))
                .clientesAfectados(facturaRepository.countClientesAfectadosPorVendedor(cc))
                .build();
    }

    // Borra el empleado y sus registros de acceso. Sus facturas se pasan a otro empleado
    // (obligatorio si tiene facturas). No se puede deshacer.
    public int eliminarDefinitivo(Integer cc, Integer reasignarA) {
        findById(cc);
        long totalFacturas = facturaRepository.countByVendedor_Cc(cc);

        int reasignadas = 0;
        if (totalFacturas > 0) {
            if (reasignarA == null)
                throw new IllegalArgumentException("El empleado tiene " + totalFacturas
                        + " factura(s). Indique a qué empleado se reasignan antes de eliminarlo, o desactívelo.");
            if (reasignarA.equals(cc))
                throw new IllegalArgumentException("No se pueden reasignar las facturas al mismo empleado que se elimina");
            Vendedor destino = vendedorRepository.findById(reasignarA)
                    .orElseThrow(() -> new EntityNotFoundException("Empleado destino no encontrado con CC: " + reasignarA));
            reasignadas = facturaRepository.reasignarVendedor(cc, destino);
        }

        int accesos = accesoRepository.eliminarDePersona(cc, "EMPLEADO");
        vendedorRepository.deleteById(cc);
        log.warn("Empleado CC {} eliminado definitivamente ({} facturas reasignadas a {}, {} accesos borrados)",
                cc, reasignadas, reasignarA, accesos);
        return reasignadas;
    }

    // ── Cambio de CC ──────────────────────────────────────────────────────
    // La CC es la llave primaria: se crea el empleado con la nueva CC, se le pasan
    // las facturas y accesos, y se borra el registro anterior.
    public CambioCcResultadoDTO cambiarCc(Integer ccAnterior, Integer ccNueva) {
        Vendedor anterior = findById(ccAnterior);
        if (ccAnterior.equals(ccNueva))
            throw new IllegalArgumentException("La nueva CC es igual a la actual");
        if (vendedorRepository.existsById(ccNueva))
            throw new IllegalArgumentException("Ya existe un empleado con la CC " + ccNueva);

        Vendedor nuevo = Vendedor.builder()
                .cc(ccNueva)
                .nombre1(anterior.getNombre1()).nombre2(anterior.getNombre2())
                .apellido1(anterior.getApellido1()).apellido2(anterior.getApellido2())
                .cargo(anterior.getCargo())
                .activo(anterior.getActivo())
                .telefono(anterior.getTelefono()).correo(anterior.getCorreo())
                .build();
        nuevo = vendedorRepository.saveAndFlush(nuevo);

        int facturas = facturaRepository.reasignarVendedor(ccAnterior, nuevo);
        int accesos  = accesoRepository.cambiarCc(ccAnterior, ccNueva, "EMPLEADO");
        vendedorRepository.deleteById(ccAnterior);

        log.warn("Empleado CC {} → {} ({} facturas, {} accesos)", ccAnterior, ccNueva, facturas, accesos);
        return CambioCcResultadoDTO.builder()
                .ccAnterior(ccAnterior).ccNueva(ccNueva)
                .facturasActualizadas(facturas).accesosActualizados(accesos)
                .build();
    }

    // ── Búsqueda ──────────────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public List<Vendedor> buscar(String q, boolean incluirInactivos) {
        // Nombre + apellido, nombre, apellido o cédula, en cualquier orden (ver BusquedaSpecs)
        return vendedorRepository.findAll(BusquedaSpecs.vendedores(q, incluirInactivos),
                Sort.by("apellido1", "nombre1"));
    }

    // ── Perfil completo con facturas filtradas ────────────────────────────

    @Transactional(readOnly = true)
    public VendedorPerfilDTO getPerfil(Integer cc, String periodo) {
        Vendedor vendedor = findById(cc);

        // Calcular rango de fechas según período
        LocalDate[] rango = calcularRango(periodo);
        LocalDate inicio = rango[0];
        LocalDate fin    = rango[1];

        // Facturas del vendedor en el período
        List<Factura> facturas = (inicio == null)
                ? facturaRepository.findByVendedor_CcOrderByFechaFacturaDesc(cc)
                : facturaRepository.findByVendedor_CcAndFechaFacturaBetweenOrderByFechaFacturaDesc(cc, inicio, fin);

        // Resumen calculado
        BigDecimal totalIngresos = facturas.stream()
                .flatMap(f -> f.getDetalles() != null ? f.getDetalles().stream() : java.util.stream.Stream.empty())
                .map(d -> d.getValorPagado() != null ? d.getValorPagado() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        long totalMensualidades = facturas.stream()
                .filter(f -> f.getTipo() == TipoFactura.MENSUALIDAD).count();
        long totalDiarios = facturas.stream()
                .filter(f -> f.getTipo() == TipoFactura.DIARIO).count();

        List<FacturaResponseDTO> facturasDTO = facturas.stream()
                .map(FacturaResponseDTO::from)
                .collect(Collectors.toList());

        return VendedorPerfilDTO.builder()
                .cc(vendedor.getCc())
                .nombre1(vendedor.getNombre1())
                .nombre2(vendedor.getNombre2())
                .apellido1(vendedor.getApellido1())
                .apellido2(vendedor.getApellido2())
                .nombreCompleto(vendedor.getNombre1() + " " + vendedor.getApellido1())
                .cargo(vendedor.getCargo())
                .activo(vendedor.getActivo())
                .telefono(vendedor.getTelefono())
                .correo(vendedor.getCorreo())
                .totalFacturas((long) facturas.size())
                .totalMensualidades(totalMensualidades)
                .totalDiarios(totalDiarios)
                .totalIngresos(totalIngresos)
                .facturas(facturasDTO)
                .build();
    }

    // ── Helper: calcular rango de fechas ──────────────────────────────────
    // Devuelve [inicio, fin]. Si inicio es null = sin filtro (todas).

    private LocalDate[] calcularRango(String periodo) {
        LocalDate hoy = LocalDate.now();

        return switch (periodo == null ? "todas" : periodo.toLowerCase()) {
            case "hoy"     -> new LocalDate[]{ hoy, hoy };
            case "semana"  -> new LocalDate[]{ hoy.with(java.time.DayOfWeek.MONDAY), hoy };
            case "mes"     -> new LocalDate[]{ hoy.withDayOfMonth(1), hoy };
            case "anio", "año" -> new LocalDate[]{ hoy.withDayOfYear(1), hoy };
            default        -> new LocalDate[]{ null, null }; // todas
        };
    }
}
