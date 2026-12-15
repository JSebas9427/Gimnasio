import { Injectable } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Observable, forkJoin, of } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';
import { ClienteService } from './cliente.service';
import { VendedorService } from './vendedor.service';
import { FacturaService, FacturaDTO } from './factura.service';
import { CambioCcResultado, ImpactoEliminacion } from '../models/models';
import {
  ConfirmarEliminacionComponent, ConfirmarEliminacionData, ConsecuenciaEliminacion, ResultadoConfirmacion
} from '../../shared/components/confirmar-eliminacion/confirmar-eliminacion.component';
import { CambiarCcComponent, CambiarCcData } from '../../shared/components/cambiar-cc/cambiar-cc.component';

/**
 * Acciones destructivas o delicadas, con su advertencia:
 *  - Eliminar facturas.
 *  - Eliminar DEFINITIVAMENTE clientes (en cascada) y empleados (reasignando sus facturas).
 *  - Desactivar / reactivar empleados.
 *  - Cambiar la CC de clientes y empleados.
 * Cada método devuelve un Observable que emite una vez: true / el resultado si se
 * hizo, false / undefined si el usuario canceló o hubo error (ya notificado).
 */
@Injectable({ providedIn: 'root' })
export class EliminacionService {

  constructor(
    private dialog: MatDialog,
    private snackBar: MatSnackBar,
    private clienteService: ClienteService,
    private vendedorService: VendedorService,
    private facturaService: FacturaService
  ) {}

  // ── Facturas ──────────────────────────────────────────────────────────

  eliminarFactura(f: FacturaDTO): Observable<boolean> {
    const persona = f.cliente
      ? `${f.cliente.nombre1 ?? ''} ${f.cliente.apellido1 ?? ''} (CC ${f.cliente.cc})`.trim()
      : (f.nombrePersona || 'Entreno diario');
    const total = f.detalles?.reduce((s, d) => s + (d.valorPagado || 0), 0) ?? 0;

    const consecuencias: ConsecuenciaEliminacion[] = [
      { icono: 'receipt_long', texto: `La factura #${f.idFactura} y su detalle (${this.cop(total)})`, grave: true },
      { icono: 'bar_chart', texto: 'Ese valor deja de contar en reportes, dashboard y totales del vendedor' },
    ];
    if (f.tipo === 'MENSUALIDAD' && f.cliente) {
      consecuencias.push({
        icono: 'event_busy',
        texto: 'Si es la última mensualidad del cliente, su membresía cambiará de estado',
        grave: true
      });
    }

    return this.confirmar({
      titulo: 'Eliminar factura',
      nombre: `Factura #${f.idFactura} — ${f.tipo === 'MENSUALIDAD' ? 'Mensualidad' : 'Entreno diario'}`,
      detalle: `${persona} · ${f.fechaFactura ?? ''}`,
      consecuencias,
      textoConfirmacion: String(f.idFactura),
      etiquetaConfirmacion: 'Escriba el número de la factura para confirmar',
      botonTexto: 'Eliminar factura',
    }).pipe(
      switchMap(r => !r ? of(false) : this.facturaService.delete(f.idFactura!).pipe(
        map(() => { this.aviso(`Factura #${f.idFactura} eliminada`); return true; }),
        catchError(e => this.fallo(e, 'Error al eliminar la factura'))
      ))
    );
  }

  // ── Eliminación definitiva de personas ────────────────────────────────

  // Cliente: borrado en cascada (cliente + sus facturas + sus accesos)
  eliminarClienteDefinitivo(cc: number): Observable<boolean> {
    return this.clienteService.getImpactoEliminacion(cc).pipe(
      switchMap(imp => this.confirmar({
        titulo: 'Eliminar cliente definitivamente',
        nombre: imp.nombreCompleto,
        detalle: `CC ${imp.cc}`,
        consecuencias: [
          { icono: 'person', texto: 'El cliente y todos sus datos', grave: true },
          {
            icono: 'receipt_long', grave: imp.facturas > 0,
            texto: imp.facturas === 0 ? 'No tiene facturas'
                                      : `${imp.facturas} factura(s) del cliente por ${this.cop(imp.totalFacturado)}`
          },
          { icono: 'sensor_door', texto: this.textoAccesos(imp) },
          { icono: 'lightbulb', texto: 'Si solo quiere ocultarlo de las listas, use "Desactivar"' },
        ],
        textoConfirmacion: String(imp.cc),
        etiquetaConfirmacion: 'Escriba la CC para confirmar',
      }).pipe(
        switchMap(r => !r ? of(false) : this.clienteService.eliminarDefinitivo(cc).pipe(
          map(() => { this.aviso(`${imp.nombreCompleto} (CC ${imp.cc}) fue eliminado definitivamente`); return true; })
        ))
      )),
      catchError(e => this.fallo(e, 'Error al eliminar el cliente'))
    );
  }

  // Empleado: se borran el empleado y sus accesos, pero sus facturas NUNCA.
  // Si tiene facturas, el diálogo obliga a elegir a qué empleado activo se pasan.
  eliminarVendedorDefinitivo(cc: number): Observable<boolean> {
    return forkJoin({
      imp:     this.vendedorService.getImpactoEliminacion(cc),
      activos: this.vendedorService.getAll(true),
    }).pipe(
      switchMap(({ imp, activos }) => {
        const destinos = activos.filter(v => v.cc !== cc);
        if (imp.facturas > 0 && destinos.length === 0) {
          this.aviso('No hay otro empleado activo que pueda recibir sus facturas. Desactívelo en su lugar.', 6000);
          return of(false);
        }

        const consecuencias: ConsecuenciaEliminacion[] = [
          { icono: 'badge', texto: 'El empleado y todos sus datos', grave: true },
          { icono: 'sensor_door', texto: this.textoAccesos(imp) },
          {
            icono: imp.facturas > 0 ? 'swap_horiz' : 'receipt_long',
            texto: imp.facturas === 0
              ? 'No tiene facturas'
              : `Sus ${imp.facturas} factura(s) (${this.cop(imp.totalFacturado)}) NO se borran: pasan al empleado que elija abajo` +
                (imp.clientesAfectados > 0 ? `, incluidas mensualidades de ${imp.clientesAfectados} cliente(s)` : '')
          },
          { icono: 'lightbulb', texto: 'Si ya no trabaja aquí, use "Desactivar": conserva todo y se puede revertir' },
        ];

        return this.confirmar({
          titulo: 'Eliminar empleado definitivamente',
          nombre: imp.nombreCompleto,
          detalle: `CC ${imp.cc}`,
          consecuencias,
          textoConfirmacion: String(imp.cc),
          etiquetaConfirmacion: 'Escriba la CC para confirmar',
          reasignacion: imp.facturas === 0 ? undefined : {
            etiqueta: 'Pasar las facturas a',
            ayuda: 'Solo empleados activos',
            opciones: destinos.map(v => ({ valor: v.cc, etiqueta: `${v.nombre1} ${v.apellido1} — CC ${v.cc}` })),
          },
        }).pipe(
          switchMap(r => !r ? of(false) : this.vendedorService.eliminarDefinitivo(cc, r.reasignarA).pipe(
            map(res => {
              this.aviso(`${imp.nombreCompleto} (CC ${imp.cc}) fue eliminado` +
                (res.facturasReasignadas ? `; ${res.facturasReasignadas} factura(s) reasignadas` : ''), 5000);
              return true;
            })
          ))
        );
      }),
      catchError(e => this.fallo(e, 'Error al eliminar el empleado'))
    );
  }

  // ── Desactivar / reactivar clientes (reversible, no borra nada) ───────

  desactivarCliente(cc: number, nombre: string): Observable<boolean> {
    if (!confirm(`¿Desactivar a ${nombre}?\n\nNo aparecerá en las listas y se le negará el acceso. ` +
                 `Sus facturas se conservan y puede reactivarlo cuando quiera.`)) return of(false);
    return this.clienteService.delete(cc).pipe(
      map(() => { this.aviso(`${nombre} fue desactivado`); return true; }),
      catchError(e => this.fallo(e, 'Error al desactivar el cliente'))
    );
  }

  reactivarCliente(cc: number, nombre: string): Observable<boolean> {
    return this.clienteService.reactivar(cc).pipe(
      map(() => { this.aviso(`${nombre} fue reactivado`); return true; }),
      catchError(e => this.fallo(e, 'Error al reactivar el cliente'))
    );
  }

  // ── Desactivar / reactivar empleados (reversible, no borra nada) ──────

  desactivarVendedor(v: { cc: number; nombre1: string; apellido1: string }): Observable<boolean> {
    const nombre = `${v.nombre1} ${v.apellido1}`;
    if (!confirm(`¿Desactivar a ${nombre}?\n\nNo podrá registrar facturas ni ingresar por el torniquete. ` +
                 `Sus facturas se conservan y puede reactivarlo cuando quiera.`)) return of(false);
    return this.vendedorService.desactivar(v.cc).pipe(
      map(() => { this.aviso(`${nombre} fue desactivado`); return true; }),
      catchError(e => this.fallo(e, 'Error al desactivar'))
    );
  }

  reactivarVendedor(v: { cc: number; nombre1: string; apellido1: string }): Observable<boolean> {
    return this.vendedorService.reactivar(v.cc).pipe(
      map(() => { this.aviso(`${v.nombre1} ${v.apellido1} fue reactivado`); return true; }),
      catchError(e => this.fallo(e, 'Error al reactivar'))
    );
  }

  private textoAccesos(imp: ImpactoEliminacion): string {
    return imp.accesos === 0 ? 'No tiene registros de acceso' : `${imp.accesos} registro(s) de acceso`;
  }

  // ── Cambio de CC ──────────────────────────────────────────────────────

  cambiarCcCliente(cc: number, nombre: string): Observable<CambioCcResultado | undefined> {
    return this.cambiarCc({
      tipo: 'cliente', ccActual: cc, nombre,
      cambiar: nueva => this.clienteService.cambiarCc(cc, nueva)
    });
  }

  cambiarCcVendedor(cc: number, nombre: string): Observable<CambioCcResultado | undefined> {
    return this.cambiarCc({
      tipo: 'empleado', ccActual: cc, nombre,
      cambiar: nueva => this.vendedorService.cambiarCc(cc, nueva)
    });
  }

  private cambiarCc(data: CambiarCcData): Observable<CambioCcResultado | undefined> {
    return this.dialog.open<CambiarCcComponent, CambiarCcData, CambioCcResultado>(
      CambiarCcComponent, { width: '460px', data, disableClose: true }
    ).afterClosed().pipe(
      map(r => {
        if (r) this.aviso(`CC cambiada: ${r.ccAnterior} → ${r.ccNueva} ` +
                          `(${r.facturasActualizadas} facturas, ${r.accesosActualizados} accesos)`, 5000);
        return r;
      })
    );
  }

  // ── Helpers ───────────────────────────────────────────────────────────

  // Devuelve el resultado del diálogo, o undefined si el usuario canceló
  private confirmar(data: ConfirmarEliminacionData): Observable<ResultadoConfirmacion | undefined> {
    return this.dialog.open<ConfirmarEliminacionComponent, ConfirmarEliminacionData, ResultadoConfirmacion>(
      ConfirmarEliminacionComponent, { width: '540px', data }
    ).afterClosed();
  }

  private aviso(msg: string, duration = 3500): void {
    this.snackBar.open(msg, 'Cerrar', { duration });
  }

  private fallo(e: any, porDefecto: string): Observable<false> {
    this.snackBar.open(e?.error?.mensaje ?? porDefecto, 'Cerrar', { duration: 5000 });
    return of(false);
  }

  private cop(v: number): string {
    return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 }).format(v || 0);
  }
}
