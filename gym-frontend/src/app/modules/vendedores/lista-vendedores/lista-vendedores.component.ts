import { Component, OnInit, AfterViewInit, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { NavegacionService } from '../../../core/services/navegacion.service';
import { EliminacionService } from '../../../core/services/eliminacion.service';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { VendedorService } from '../../../core/services/vendedor.service';
import { Vendedor } from '../../../core/models/models';
import { FormVendedorComponent } from '../form-vendedor/form-vendedor.component';
import { MatTableDataSource } from '@angular/material/table';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';

@Component({
  selector: 'app-lista-vendedores',
  templateUrl: './lista-vendedores.component.html',
  styleUrls: ['./lista-vendedores.component.scss']
})
export class ListaVendedoresComponent implements OnInit, AfterViewInit {

 vendedores = new MatTableDataSource<Vendedor>([]);
@ViewChild(MatPaginator) paginator!: MatPaginator;
@ViewChild(MatSort) sort!: MatSort;
  cargando = false;
  terminoBusqueda = '';
  mostrarInactivos = false;   // por defecto solo empleados activos
  private busqueda$ = new Subject<string>();

  columnas = ['cc', 'nombreCompleto', 'cargo', 'telefono', 'correo', 'acciones'];

  constructor(
    private vendedorService: VendedorService,
    private router: Router,
    private navegacion: NavegacionService,
    private eliminacion: EliminacionService,
    private dialog: MatDialog,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.cargar();
    this.busqueda$.pipe( 
      debounceTime(350),
      distinctUntilChanged()
    ).subscribe(() => this.cargar());
  }
  ngAfterViewInit(): void {
  this.vendedores.paginator = this.paginator;
  this.vendedores.sort = this.sort;
}

 cargar(): void {
  this.cargando = true;
  this.vendedorService.buscar(this.terminoBusqueda, this.mostrarInactivos).subscribe({
    next: d => { this.vendedores.data = d; this.cargando = false; },
    error: () => { this.snackBar.open('Error al cargar vendedores', 'Cerrar', { duration: 3000 }); this.cargando = false; }
  });
}

  onBusquedaChange(): void {
    this.busqueda$.next(this.terminoBusqueda);
  }

  verPerfil(cc: number): void {
    this.navegacion.perfilVendedor(cc);
  }

  abrir(vendedor?: Vendedor): void {
    this.dialog.open(FormVendedorComponent, { width: '540px', data: vendedor ?? null })
      .afterClosed().subscribe(r => { if (r) this.cargar(); });
  }

  // Acción normal: desactivar (reversible, conserva sus facturas)
  desactivar(v: Vendedor): void {
    this.eliminacion.desactivarVendedor(v).subscribe(ok => { if (ok) this.cargar(); });
  }

  reactivar(v: Vendedor): void {
    this.eliminacion.reactivarVendedor(v).subscribe(ok => { if (ok) this.cargar(); });
  }

  // Eliminación física para registros creados por error: si tiene facturas,
  // la advertencia obliga a pasarlas a otro empleado (nunca se borran)
  eliminar(v: Vendedor): void {
    this.eliminacion.eliminarVendedorDefinitivo(v.cc).subscribe(ok => { if (ok) this.cargar(); });
  }
}
