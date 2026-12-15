package com.gimnasio.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Data;

// PATCH /clientes/{cc}/cc y /vendedores/{cc}/cc
@Data
public class CambioCcRequestDTO {

    @NotNull(message = "La nueva CC es obligatoria")
    @Positive(message = "La CC debe ser un número positivo")
    private Integer nuevaCc;
}
