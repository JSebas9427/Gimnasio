import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Vendedor, ImpactoEliminacion, CambioCcResultado } from '../models/models';

export interface VendedorPerfilDTO {
  cc: number;
  nombre1: string;
  nombre2: string;
  apellido1: string;
  apellido2: string;
  nombreCompleto: string;
  cargo: string;
  activo: boolean;
  telefono: string;
  correo: string;
  totalFacturas: number;
  totalMensualidades: number;
  totalDiarios: number;
  totalIngresos: number;
  facturas: any[];
}

export type PeriodoVendedor = 'todas' | 'hoy' | 'semana' | 'mes' | 'anio';

@Injectable({ providedIn: 'root' })
export class VendedorService {
  private url = `${environment.apiUrl}/vendedores`;

  constructor(private http: HttpClient) {}

  // soloActivos=true para los selectores de vendedor al facturar
  getAll(soloActivos = false): Observable<Vendedor[]> {
    return this.http.get<Vendedor[]>(this.url, { params: new HttpParams().set('soloActivos', soloActivos) });
  }

  buscar(q: string, incluirInactivos = false): Observable<Vendedor[]> {
    let params = new HttpParams().set('incluirInactivos', incluirInactivos);
    if (q) params = params.set('q', q);
    return this.http.get<Vendedor[]>(`${this.url}/buscar`, { params });
  }

  getPerfil(cc: number, periodo: PeriodoVendedor = 'todas'): Observable<VendedorPerfilDTO> {
    const params = new HttpParams().set('periodo', periodo);
    return this.http.get<VendedorPerfilDTO>(`${this.url}/${cc}/perfil`, { params });
  }

  getById(cc: number): Observable<Vendedor> {
    return this.http.get<Vendedor>(`${this.url}/${cc}`);
  }

  create(vendedor: Vendedor): Observable<Vendedor> {
    return this.http.post<Vendedor>(this.url, vendedor);
  }

  update(cc: number, vendedor: Vendedor): Observable<Vendedor> {
    return this.http.put<Vendedor>(`${this.url}/${cc}`, vendedor);
  }

  // Desactivar: no borra nada, sus facturas se conservan
  desactivar(cc: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${cc}`);
  }

  reactivar(cc: number): Observable<void> {
    return this.http.patch<void>(`${this.url}/${cc}/reactivar`, {});
  }

  // ── Eliminación FÍSICA (empleado + accesos). Sus facturas no se borran:
  //    si tiene, se pasan al empleado reasignarA (obligatorio en ese caso) ──
  getImpactoEliminacion(cc: number): Observable<ImpactoEliminacion> {
    return this.http.get<ImpactoEliminacion>(`${this.url}/${cc}/impacto-eliminacion`);
  }

  eliminarDefinitivo(cc: number, reasignarA?: number | null): Observable<{ facturasReasignadas: number }> {
    let params = new HttpParams();
    if (reasignarA) params = params.set('reasignarA', reasignarA);
    return this.http.delete<{ facturasReasignadas: number }>(`${this.url}/${cc}/definitivo`, { params });
  }

  // Corrige una CC mal digitada (mueve facturas y accesos a la nueva CC)
  cambiarCc(cc: number, nuevaCc: number): Observable<CambioCcResultado> {
    return this.http.patch<CambioCcResultado>(`${this.url}/${cc}/cc`, { nuevaCc });
  }
}
