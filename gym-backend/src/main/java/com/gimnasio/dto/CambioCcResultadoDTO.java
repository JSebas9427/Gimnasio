package com.gimnasio.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CambioCcResultadoDTO {
    private Integer ccAnterior;
    private Integer ccNueva;
    private int     facturasActualizadas;
    private int     accesosActualizados;
}
