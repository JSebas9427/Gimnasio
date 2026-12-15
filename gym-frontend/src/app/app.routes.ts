import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  {
    path: 'dashboard',
    loadChildren: () => import('./modules/dashboard/dashboard.module').then(m => m.DashboardModule)
  },
  {
    path: 'reportes',
    loadChildren: () => import('./modules/reportes/reportes.module').then(m => m.ReportesModule)
  },
  {
    path: 'planes',
    loadChildren: () => import('./modules/planes/planes.module').then(m => m.PlanesModule)
  },
  {
    path: 'clientes',
    loadChildren: () => import('./modules/clientes/clientes.module').then(m => m.ClientesModule)
  },
  {
    path: 'vendedores',
    loadChildren: () => import('./modules/vendedores/vendedores.module').then(m => m.VendedoresModule)
  },
  {
    path: 'facturas',
    loadChildren: () => import('./modules/facturas/facturas.module').then(m => m.FacturasModule)
  },
  {
    path: 'metodos-pago',
    loadChildren: () => import('./modules/metodos-pago/metodos-pago.module').then(m => m.MetodosPagoModule)
  },
  {
    path: 'establecimiento',
    loadComponent: () => import('./modules/establecimiento/establecimiento.component').then(m => m.EstablecimientoComponent)
  },
  { path: '**', redirectTo: 'dashboard' }
];
