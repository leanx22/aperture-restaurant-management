import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent } from '@ionic/angular/standalone';
import { Router } from '@angular/router';
import { ProductFormComponent } from '../../dentro-components/products/create-product-form/product-form.component';
import { AuthShellComponent } from 'src/app/shared/ui/auth-shell/auth-shell.component';
import { BrandBackHeaderComponent } from 'src/app/shared/ui/brand-back-header/brand-back-header.component';

type ProductCreationContext = {
  eyebrow: string;
  title: string;
  subtitle: string;
  entityLabel: string;
  typeSelectorLabel: string;
  typeOptions: Array<{ value: 'dish' | 'drink' | 'dessert'; label: string }>;
  fixedType: 'dish' | 'drink' | 'dessert' | null;
};

@Component({
  selector: 'app-new-product',
  templateUrl: './new-product.page.html',
  styleUrls: ['./new-product.page.scss'],
  standalone: true,
  imports: [IonContent, CommonModule, FormsModule, ProductFormComponent, AuthShellComponent, BrandBackHeaderComponent]
})
export class NewProductPage implements OnInit {
  private router = inject(Router);
  backRoute = '/home';

  pageContext: ProductCreationContext = {
    eyebrow: 'Productos',
    title: 'Alta de producto',
    subtitle: 'Cargá fotos, datos clave y el tipo de producto usando el mismo criterio visual del acceso principal.',
    entityLabel: 'producto',
    typeSelectorLabel: 'Tipo de producto',
    typeOptions: [
      { value: 'dish', label: 'Plato' },
      { value: 'drink', label: 'Bebida' },
      { value: 'dessert', label: 'Postre' }
    ],
    fixedType: null
  };

  constructor() {}

  ngOnInit() {
    const currentUrl = this.router.url;

    if (currentUrl.startsWith('/cocinero/')) {
      this.backRoute = '/cocinero';
      this.pageContext = {
        eyebrow: 'Nueva preparación',
        title: '',
        subtitle: '',
        entityLabel: 'preparación',
        typeSelectorLabel: 'Tipo de preparación',
        typeOptions: [
          { value: 'dish', label: 'Plato' },
          { value: 'dessert', label: 'Postre' }
        ],
        fixedType: null
      };

      return;
    }

    if (currentUrl.startsWith('/cantinero/')) {
      this.backRoute = '/cantinero';
      this.pageContext = {
        eyebrow: 'Nueva bebida',
        title: '',
        subtitle: '',
        entityLabel: 'bebida',
        typeSelectorLabel: 'Tipo de producto',
        typeOptions: [{ value: 'drink', label: 'Bebida' }],
        fixedType: 'drink'
      };
    }
  }

}
