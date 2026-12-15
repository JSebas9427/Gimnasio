package com.gimnasio.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.*;

// Datos del gimnasio que se imprimen en la factura. Es un único registro (id = 1).
@Entity
@Table(name = "establecimiento")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Establecimiento {

    public static final int ID_UNICO = 1;

    @Id
    @Column(name = "id")
    private Integer id;

    @NotBlank(message = "El nombre es obligatorio")
    @Size(max = 60)
    @Column(name = "nombre", nullable = false, length = 60)
    private String nombre;

    // NIT u otro número de identificación tributaria
    @Size(max = 30)
    @Column(name = "nit", length = 30)
    private String nit;

    @Size(max = 100)
    @Column(name = "direccion", length = 100)
    private String direccion;

    @Size(max = 20)
    @Column(name = "telefono", length = 20)
    private String telefono;
}
