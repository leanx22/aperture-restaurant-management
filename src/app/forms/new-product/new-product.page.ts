import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent, IonHeader, IonTitle, IonToolbar, IonBackButton, IonButton } from '@ionic/angular/standalone';
import { ProductFormComponent } from "src/app/shared/components/product-form/product-form.component";

@Component({
  selector: 'app-new-product',
  templateUrl: './new-product.page.html',
  styleUrls: ['./new-product.page.scss'],
  standalone: true,
  imports: [IonContent, IonHeader, IonTitle, IonToolbar, CommonModule, FormsModule, ProductFormComponent, IonBackButton, IonButton]
})
export class NewProductPage implements OnInit {

  constructor() { }

  ngOnInit() {
  }

}
