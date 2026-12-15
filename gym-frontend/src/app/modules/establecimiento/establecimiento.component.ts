import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { EstablecimientoService } from '../../core/services/establecimiento.service';
import { Establecimiento } from '../../core/models/models';

// Ajustes → Datos del establecimiento: lo que se imprime en el encabezado de la factura
@Component({
  selector: 'app-establecimiento',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatCardModule, MatFormFieldModule, MatInputModule,
            MatButtonModule, MatIconModule, MatProgressSpinnerModule, MatSnackBarModule],
  templateUrl: './establecimiento.component.html',
  styleUrls: ['./establecimiento.component.scss']
})
export class EstablecimientoComponent implements OnInit {

  form: FormGroup;
  cargando = true;
  guardando = false;

  constructor(
    fb: FormBuilder,
    private service: EstablecimientoService,
    private snackBar: MatSnackBar
  ) {
    this.form = fb.group({
      nombre:    ['', [Validators.required, Validators.maxLength(60)]],
      nit:       ['', Validators.maxLength(30)],
      direccion: ['', Validators.maxLength(100)],
      telefono:  ['', Validators.maxLength(20)],
    });
  }

  ngOnInit(): void {
    this.service.obtener().subscribe({
      next: e => { this.form.reset(this.aFormulario(e)); this.cargando = false; },
      error: () => {
        this.cargando = false;
        this.snackBar.open('Error al cargar los datos del establecimiento', 'Cerrar', { duration: 4000 });
      }
    });
  }

  // Vista previa del encabezado de la factura con lo que se está escribiendo
  get vista(): Establecimiento {
    return this.form.value;
  }

  guardar(): void {
    if (this.form.invalid || this.guardando) return;
    this.guardando = true;
    this.service.actualizar(this.form.value).subscribe({
      next: e => {
        this.guardando = false;
        this.form.reset(this.aFormulario(e));   // deja el formulario "sin cambios"
        this.snackBar.open('Datos del establecimiento guardados', 'Cerrar', { duration: 2500 });
      },
      error: err => {
        this.guardando = false;
        this.snackBar.open(err.error?.mensaje ?? 'Error al guardar', 'Cerrar', { duration: 4000 });
      }
    });
  }

  private aFormulario(e: Establecimiento) {
    return { nombre: e.nombre ?? '', nit: e.nit ?? '', direccion: e.direccion ?? '', telefono: e.telefono ?? '' };
  }
}
