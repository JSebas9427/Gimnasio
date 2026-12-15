import { Component } from '@angular/core';
import { NavigationEnd, Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { filter } from 'rxjs/operators';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';

interface ItemMenu { label: string; icon: string; route: string; }

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatToolbarModule,
    MatSidenavModule,
    MatListModule,
    MatIconModule,
    MatButtonModule,
  ],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent {
  title = 'Gimnasio';
  sidenavOpen = true;

  menuItems: ItemMenu[] = [
    { label: 'Dashboard',   icon: 'dashboard',       route: '/dashboard'  },
    { label: 'Reportes',    icon: 'bar_chart',        route: '/reportes'   },
    { label: 'Clientes',    icon: 'people',           route: '/clientes'   },
    { label: 'Empleados',  icon: 'badge',            route: '/vendedores' },
    { label: 'Facturas',    icon: 'receipt_long',     route: '/facturas'   },
  ];

  // Grupo desplegable "Ajustes" (último en el menú)
  ajustesItems: ItemMenu[] = [
    { label: 'Planes',                    icon: 'fitness_center', route: '/planes'          },
    { label: 'Métodos de pago',           icon: 'payments',       route: '/metodos-pago'    },
    { label: 'Establecimiento',           icon: 'storefront',     route: '/establecimiento' },
  ];
  ajustesAbierto = false;

  constructor(private router: Router) {
    // Si se entra (o se navega) a una pantalla de Ajustes, el grupo se abre solo
    this.router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe(e => {
      const url = (e as NavigationEnd).urlAfterRedirects;
      if (this.ajustesItems.some(i => url.startsWith(i.route))) this.ajustesAbierto = true;
    });
  }

  get ajustesActivo(): boolean {
    return this.ajustesItems.some(i => this.router.url.startsWith(i.route));
  }
}
