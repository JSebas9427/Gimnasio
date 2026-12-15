import { Component, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';

export interface ConsecuenciaEliminacion {
  icono: string;
  texto: string;
  grave?: boolean;          // se resalta en rojo
}

export interface ConfirmarEliminacionData {
  titulo: string;                         // "Eliminar cliente definitivamente"
  nombre: string;                         // a quién/qué se elimina
  detalle?: string;                       // "CC 1023456"
  consecuencias: ConsecuenciaEliminacion[];
  textoConfirmacion: string;              // lo que el usuario debe escribir (CC o # factura)
  etiquetaConfirmacion: string;           // "Escriba la CC para confirmar"
  botonTexto?: string;
  // Si viene, además hay que elegir a quién se pasan los registros (p. ej. facturas)
  reasignacion?: {
    etiqueta: string;                     // "Pasar las facturas a"
    ayuda?: string;
    opciones: { valor: number; etiqueta: string }[];
  };
}

export interface ResultadoConfirmacion {
  reasignarA?: number;
}

// Advertencia de eliminación física. Devuelve un ResultadoConfirmacion solo si el
// usuario escribió exactamente el texto de confirmación (y eligió destino, si aplica).
@Component({
  selector: 'app-confirmar-eliminacion',
  standalone: true,
  imports: [CommonModule, FormsModule, MatDialogModule, MatButtonModule, MatIconModule,
            MatFormFieldModule, MatInputModule, MatSelectModule],
  templateUrl: './confirmar-eliminacion.component.html',
  styleUrls: ['./confirmar-eliminacion.component.scss']
})
export class ConfirmarEliminacionComponent {

  textoEscrito = '';
  reasignarA: number | null = null;

  constructor(
    private ref: MatDialogRef<ConfirmarEliminacionComponent, ResultadoConfirmacion>,
    @Inject(MAT_DIALOG_DATA) public data: ConfirmarEliminacionData
  ) {}

  get confirmado(): boolean {
    const textoOk = this.textoEscrito.trim() === String(this.data.textoConfirmacion);
    const destinoOk = !this.data.reasignacion || this.reasignarA !== null;
    return textoOk && destinoOk;
  }

  confirmar(): void {
    if (!this.confirmado) return;
    this.ref.close(this.data.reasignacion ? { reasignarA: this.reasignarA! } : {});
  }

  cancelar(): void {
    this.ref.close();
  }
}
