import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Establecimiento } from '../models/models';

@Injectable({ providedIn: 'root' })
export class EstablecimientoService {
  private url = `${environment.apiUrl}/establecimiento`;

  constructor(private http: HttpClient) {}

  obtener(): Observable<Establecimiento> {
    return this.http.get<Establecimiento>(this.url);
  }

  actualizar(datos: Establecimiento): Observable<Establecimiento> {
    return this.http.put<Establecimiento>(this.url, datos);
  }
}
