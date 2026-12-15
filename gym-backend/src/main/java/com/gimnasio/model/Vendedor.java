package com.gimnasio.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.*;
import lombok.*;

@Entity
@Table(name = "vendedor")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Vendedor {

    @Id
    @Column(name = "CC", length = 10)
    private Integer cc;

    @NotBlank
    @Size(max = 20)
    @Column(name = "nombre_1", nullable = false, length = 20)
    private String nombre1;

    @Size(max = 20)
    @Column(name = "nombre_2", length = 20)
    private String nombre2;

    @NotBlank
    @Size(max = 20)
    @Column(name = "apellido_1", nullable = false, length = 20)
    private String apellido1;

    @Size(max = 20)
    @Column(name = "apellido_2", length = 20)
    private String apellido2;

    @Size(max = 20)
    @Column(name = "cargo", length = 20)
    private String cargo;

    @Size(max = 10)
    @Column(name = "telefono", length = 10)
    private String telefono;

    @Email
    @Size(max = 50)                         // ← ajustado a 50
    @Column(name = "correo", length = 50)   // ← ajustado a 50
    private String correo;

    // false = desactivado (ya no trabaja aquí): se oculta al facturar y se le niega el acceso,
    // pero sus facturas se conservan. Nullable a propósito: al agregar la columna, los
    // empleados existentes quedan en NULL, que se interpreta como activo.
    @Column(name = "activo")
    private Boolean activo;

    @PrePersist
    public void prePersist() {
        if (this.activo == null) this.activo = true;
    }

    // NULL (empleados anteriores a la columna) cuenta como activo.
    // JPA usa acceso por campo, así que este getter solo afecta al código y al JSON.
    public Boolean getActivo() {
        return !Boolean.FALSE.equals(activo);
    }
}
