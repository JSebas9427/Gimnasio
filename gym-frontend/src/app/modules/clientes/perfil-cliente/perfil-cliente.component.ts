import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ClienteService, ClientePerfilDTO } from '../../../core/services/cliente.service';
import { FormFacturaComponent } from '../../facturas/form-factura/form-factura.component';
import { FormClienteComponent } from '../form-cliente/form-cliente.component';
import { NavegacionService } from '../../../core/services/navegacion.service';
import { EliminacionService } from '../../../core/services/eliminacion.service';

@Component({
  selector: 'app-perfil-cliente',
  templateUrl: './perfil-cliente.component.html',
  styleUrls: ['./perfil-cliente.component.scss']
})
export class PerfilClienteComponent implements OnInit {

  perfil: ClientePerfilDTO | null = null;
  cargando = true;
  cc!: number;

  columnasFacturas = ['idFactura', 'fechaFactura', 'tipo', 'planNombre', 'metodoPago', 'valor', 'vigencia', 'acciones'];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private clienteService: ClienteService,
    private dialog: MatDialog,
    private snackBar: MatSnackBar,
    public navegacion: NavegacionService,
    private eliminacion: EliminacionService
  ) {}

  ngOnInit(): void {
    this.cc = Number(this.route.snapshot.paramMap.get('cc'));
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.clienteService.getPerfil(this.cc).subscribe({
      next: d => { this.perfil = d; this.cargando = false; },
      error: () => {
        this.snackBar.open('Error al cargar el perfil', 'Cerrar', { duration: 3000 });
        this.cargando = false;
      }
    });
  }

  volver(): void {
    this.router.navigate(['/clientes']);
  }

  editarCliente(): void {
    // Cargar datos completos del cliente para el formulario
    this.clienteService.getById(this.cc).subscribe(cliente => {
      this.dialog.open(FormClienteComponent, {
        width: '540px',
        data: cliente
      }).afterClosed().subscribe(r => {
        if (r) this.cargar(); // recargar perfil si hubo cambios
      });
    });
  }

  nuevaFactura(): void {
    this.dialog.open(FormFacturaComponent, {
      width: '520px',
      data: { ccPreseleccionado: this.cc }
    }).afterClosed().subscribe(r => { if (r) this.cargar(); });
  }

  editarFactura(factura: any): void {
    this.dialog.open(FormFacturaComponent, {
      width: '540px',
      data: { factura }
    }).afterClosed().subscribe(r => { if (r) this.cargar(); });
  }

  eliminarFactura(factura: any): void {
    this.eliminacion.eliminarFactura(factura).subscribe(ok => { if (ok) this.cargar(); });
  }

  cambiarCc(): void {
    if (!this.perfil) return;
    this.eliminacion.cambiarCcCliente(this.cc, this.perfil.nombreCompleto).subscribe(r => {
      if (!r) return;
      // Misma ruta con otro parámetro: Angular reutiliza el componente, así que se recarga a mano
      this.cc = r.ccNueva;
      this.router.navigate(['/clientes', r.ccNueva], { replaceUrl: true });
      this.cargar();
    });
  }

  eliminarDefinitivo(): void {
    this.eliminacion.eliminarClienteDefinitivo(this.cc).subscribe(ok => {
      if (ok) this.router.navigate(['/clientes'], { replaceUrl: true });
    });
  }

  getEstadoClass(estado: string): string {
    return { 'ACTIVO': 'badge-activo', 'AGOTADO': 'badge-agotado', 'SIN_PLAN': 'badge-sin-plan' }[estado] ?? '';
  }

  getEstadoLabel(estado: string): string {
    return { 'ACTIVO': 'Membresía activa', 'AGOTADO': 'Membresía agotada', 'SIN_PLAN': 'Sin plan activo' }[estado] ?? estado;
  }

  getEstadoIcon(estado: string): string {
    return { 'ACTIVO': 'check_circle', 'AGOTADO': 'warning', 'SIN_PLAN': 'person_off' }[estado] ?? 'info';
  }

  getDiasLabel(dias: number | null): string {
    if (dias === null) return '—';
    if (dias > 0)  return `${dias} días restantes`;
    if (dias === 0) return 'Vence hoy';
    return `Venció hace ${Math.abs(dias)} días`;
  }

  getDiasClass(dias: number | null): string {
    if (dias === null) return 'dias-null';
    if (dias > 5)  return 'dias-ok';
    if (dias >= 0) return 'dias-warning';
    return 'dias-vencido';
  }

  getValorFactura(factura: any): number {
    if (!factura.detalles?.length) return 0;
    return factura.detalles.reduce((s: number, d: any) => s + (d.valorPagado || 0), 0);
  }

  formatCOP(valor: number): string {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency', currency: 'COP', minimumFractionDigits: 0
    }).format(valor || 0);
  }

  // Desactivar / Reactivar: solo se muestra el botón que aplica según perfil.activo
  desactivarCliente(): void {
    if (!this.perfil) return;
    this.eliminacion.desactivarCliente(this.cc, this.perfil.nombreCompleto).subscribe(ok => { if (ok) this.cargar(); });
  }

  reactivarCliente(): void {
    if (!this.perfil) return;
    this.eliminacion.reactivarCliente(this.cc, this.perfil.nombreCompleto).subscribe(ok => { if (ok) this.cargar(); });
  }
}
