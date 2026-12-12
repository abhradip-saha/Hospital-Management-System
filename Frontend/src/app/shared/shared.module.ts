import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { StaffNavbarComponent } from '../staff-navbar/staff-navbar.component';

@NgModule({
  declarations: [StaffNavbarComponent],
  imports: [CommonModule, RouterLink],
  exports: [StaffNavbarComponent],
})
export class SharedModule {}
