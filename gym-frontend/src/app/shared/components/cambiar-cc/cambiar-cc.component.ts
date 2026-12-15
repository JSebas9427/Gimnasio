import { Component, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Observable } from 'rxjs';
import { CambioCcResultado } from '../../../core/models/models';

export interface CambiarCcData {
  tipo: 'cliente' | 'empleado';
  ccActual: number;
  nombre: string;
  // Llamada al backend (ClienteService.cambiarCc o VendedorService.cambiarCc)
  cambiar: (nuevaCc: number) => Observable<CambioCcResultado>;
}

// Corrige una CC mal digitada. Devuelve el CambioCcResultado si se aplicó.
@Component({
  selector: 'app-cambiar-cc',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatDialogModule, MatButtonModule, MatIconModule,
            MatFormFieldModule, MatInputModule, MatProgressSpinnerModule],
  templateUrl: './cambiar-cc.component.html',
  styleUrls: ['./cambiar-cc.component.scss']
})
export class CambiarCcComponent {

  // INT de MySQL: máximo 2.147.483.647
  nuevaCc = new FormControl<number | null>(null, [
    Validators.required, Validators.min(1), Validators.max(2147483647)
  ]);
  confirmacion = new FormControl<number | null>(null, Validators.required);
  guardando = false;
  error = '';

  constructor(
    private ref: MatDialogRef<CambiarCcComponent, CambioCcResultado>,
    @Inject(MAT_DIALOG_DATA) public data: CambiarCcData
  ) {}

  get coincide(): boolean {
    return this.nuevaCc.value !== null && this.nuevaCc.value === this.confirmacion.value;
  }

  get igualALaActual(): boolean {
    return this.nuevaCc.value === this.data.ccActual;
  }

  get puedeGuardar(): boolean {
    return this.nuevaCc.valid && this.coincide && !this.igualALaActual && !this.guardando;
  }

  guardar(): void {
    if (!this.puedeGuardar) return;
    this.guardando = true;
    this.error = '';
    this.data.cambiar(this.nuevaCc.value!).subscribe({
      next: r => this.ref.close(r),
      error: e => {
        this.guardando = false;
        this.error = e.error?.mensaje ?? 'No se pudo cambiar la CC';
      }
    });
  }

  cancelar(): void { this.ref.close(); }
}
