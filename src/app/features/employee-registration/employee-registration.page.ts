import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent, IonHeader, IonTitle, IonToolbar, IonButton } from '@ionic/angular/standalone';
import { UiFeedbackProcess } from 'src/app/services/ui-feedback-process/ui-feedback-process';

@Component({
  selector: 'app-employee-registration',
  templateUrl: './employee-registration.page.html',
  styleUrls: ['./employee-registration.page.scss'],
  standalone: true,
  imports: [IonContent, IonHeader, IonTitle, IonToolbar, CommonModule, FormsModule]
})
export class EmployeeRegistrationPage implements OnInit {
  private reportService = inject(UiFeedbackProcess); 
  
  constructor() { }
  ngOnInit() {
  }

}
