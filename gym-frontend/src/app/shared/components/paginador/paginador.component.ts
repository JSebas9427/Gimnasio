import { ChangeDetectionStrategy, ChangeDetectorRef, Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatPaginator, MatPaginatorIntl } from '@angular/material/paginator';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';

// Valor interno de "Todos los registros"
export const TODOS = Number.MAX_SAFE_INTEGER;

/**
 * Paginador de la app: opciones 10 / 20 / 50 / Todos, textos en español.
 *
 * Extiende MatPaginator (y se registra como tal), así que se usa igual:
 *   <app-paginador></app-paginador>
 *   @ViewChild(MatPaginator) paginator!: MatPaginator;   → dataSource.paginator = paginator
 *
 * La opción elegida se recuerda por tabla si se indica [clave]="'clientes'".
 */
@Component({
  selector: 'app-paginador',
  standalone: true,
  imports: [CommonModule, MatButtonModule, MatIconModule, MatSelectModule, MatTooltipModule],
  templateUrl: './paginador.component.html',
  styleUrls: ['./paginador.component.scss'],
  providers: [{ provide: MatPaginator, useExisting: PaginadorComponent }],
  changeDetection: ChangeDetectionStrategy.Default,
})
export class PaginadorComponent extends MatPaginator implements OnInit {

  readonly TODOS = TODOS;

  // Si viene, la cantidad por página elegida se guarda en el navegador para esa tabla
  @Input() clave?: string;

  constructor(intl: MatPaginatorIntl, cdr: ChangeDetectorRef) {
    super(intl, cdr);
    this.pageSizeOptions = [10, 20, 50, TODOS];
    this.pageSize = 10;
    this.showFirstLastButtons = true;
  }

  override ngOnInit(): void {
    const guardado = this.leerGuardado();
    if (guardado) this.pageSize = guardado;
    super.ngOnInit();
  }

  cambiarTamano(valor: number): void {
    this._changePageSize(valor);
    this.guardar(valor);
  }

  etiqueta(opcion: number): string {
    return opcion === TODOS ? 'Todos' : String(opcion);
  }

  get rango(): string {
    if (this.length === 0) return '0 de 0';
    const inicio = this.pageIndex * this.pageSize;
    const fin = Math.min(inicio + this.pageSize, this.length);
    return `${inicio + 1} – ${fin} de ${this.length}`;
  }

  get mostrarNavegacion(): boolean {
    return this.pageSize !== TODOS && this.getNumberOfPages() > 1;
  }

  private leerGuardado(): number | null {
    if (!this.clave) return null;
    try {
      const v = Number(localStorage.getItem(`paginador.${this.clave}`));
      return this.pageSizeOptions.includes(v) ? v : null;
    } catch { return null; }
  }

  private guardar(valor: number): void {
    if (!this.clave) return;
    try { localStorage.setItem(`paginador.${this.clave}`, String(valor)); } catch { /* sin almacenamiento */ }
  }
}
