package com.gimnasio.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

// Lo que se borraría al eliminar definitivamente a un cliente o empleado.
// El frontend lo muestra en la advertencia antes de confirmar.
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ImpactoEliminacionDTO {
    private Integer    cc;
    private String     nombreCompleto;
    private String     tipoPersona;        // CLIENTE | EMPLEADO
    private long       facturas;           // facturas que se eliminan (con sus detalles)
    private BigDecimal totalFacturado;     // suma pagada en esas facturas
    private long       accesos;            // registros de acceso que se eliminan
    private long       clientesAfectados;  // solo empleados: clientes cuyas mensualidades vendió
}
